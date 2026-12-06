import "server-only";
import { prisma } from "@/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import { LOW_STOCK_THRESHOLD, PAGE_SIZE } from "@/lib/constants";
import { converToPlainObject } from "@/lib/utils";
import { getSessionUser, requireAdminUser, requireUser } from "@/lib/auth-guard";
import { expireUnpaidOrders } from "@/lib/orders/lifecycle";
import { PAID_STATUSES, type OrderStatus } from "@/lib/orders/status";
import { canWithdraw, withdrawalBasis } from "@/lib/orders/withdrawal";

// Order reads for Server Components (not Server Actions, so not callable from
// the browser). Each checks who is asking, then cancels any unpaid orders in
// view whose payment window has passed, so a page never shows a stale
// "awaiting payment".

/**
 * An order for its owner or an admin. Anyone else gets null, the same answer
 * as for an order that does not exist, so order IDs reveal nothing.
 */
export async function getOrderForViewer(orderId: string) {
  const viewer = await getSessionUser();
  if (!viewer) return null;

  await expireUnpaidOrders({ id: orderId });

  const order = await prisma.order.findFirst({
    where: { id: orderId },
    include: {
      orderItems: true,
      user: { select: { name: true, email: true } },
      withdrawals: { include: { items: true }, orderBy: { requestedAt: "asc" } },
      refunds: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!order) return null;
  if (order.userId !== viewer.id && viewer.role !== "admin") return null;
  return converToPlainObject(order);
}

// get user's orders
export async function listMyOrders({
  limit = PAGE_SIZE,
  page,
}: {
  limit?: number;
  page: number;
}) {
  const { id: userId } = await requireUser();

  await expireUnpaidOrders({ userId });

  const data = await prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    skip: (page - 1) * limit,
  });

  const dataCount = await prisma.order.count({
    where: { userId },
  });

  return {
    data,
    totalPages: Math.ceil(dataCount / limit),
  };
}

type SalesDataType = {
  month: string;
  totalSales: number;
}[];

// get sales data & order summary
export async function getOrderSummary() {
  await requireAdminUser();

  // Paid orders only; unpaid and cancelled orders are not sales
  const ordersCount = await prisma.order.count({ where: { status: { in: [...PAID_STATUSES] } } });
  const productsCount = await prisma.product.count();
  const usersCount = await prisma.user.count({ where: { role: "user" } });

  // Work waiting for the shop
  const [toShip, openReturns, lowStock] = await Promise.all([
    prisma.order.count({ where: { status: "PAID" } }),
    prisma.withdrawal.count({ where: { status: { in: ["REQUESTED", "RECEIVED"] } } }),
    prisma.productVariant.count({ where: { stock: { lte: LOW_STOCK_THRESHOLD } } }),
  ]);

  // calculate total sales
  // Sales count paid orders only (PAID_STATUSES); unpaid and cancelled orders are not revenue
  const totalSales = await prisma.order.aggregate({
    where: { status: { in: [...PAID_STATUSES] } },
    _sum: { totalPrice: true },
  });

  // get monthly sales - write sql query
  /*
  [
    { month: "07/26", totalSales: Decimal("500.00") },
    { month: "08/26", totalSales: Decimal("900.00") },
  ] */
  const salesDataRaw = await prisma.$queryRaw<
    Array<{ month: string; totalSales: Prisma.Decimal }>
  >`SELECT to_char("paidAt", 'MM/YY') as "month", sum("totalPrice") as "totalSales" FROM "Order" WHERE "status" IN ('PAID', 'SHIPPED', 'DELIVERED') GROUP BY to_char("paidAt", 'MM/YY') ORDER BY min("paidAt")`;

  const salesData: SalesDataType = salesDataRaw.map((entry) => ({
    month: entry.month,
    totalSales: Number(entry.totalSales),
  }));

  // get latest sales
  const latestSales = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: { name: true },
      },
    },
    take: 6,
  });

  return {
    ordersCount,
    productsCount,
    usersCount,
    toShip,
    openReturns,
    lowStock,
    totalSales,
    latestSales,
    salesData,
  };
}

// admin orders
export async function listOrdersForAdmin({
  query = "",
  status,
  limit = PAGE_SIZE,
  page,
}: {
  query?: string;
  /** One status only, e.g. PAID for the orders waiting to be shipped */
  status?: OrderStatus;
  limit?: number;
  page: number;
}) {
  await requireAdminUser();

  await expireUnpaidOrders();

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      query,
    );

  const queryFilter: Prisma.OrderWhereInput =
    query && query !== "all"
      ? isUuid
        ? { id: query }
        : {
            OR: [
              { orderNumber: { contains: query.trim(), mode: "insensitive" } },
              { user: { is: { name: { contains: query, mode: "insensitive" } } } },
            ],
          }
      : {};

  const where: Prisma.OrderWhereInput = { ...queryFilter, ...(status ? { status } : {}) };

  const [data, dataCount, counts] = await Promise.all([
    prisma.order.findMany({
      where,
      // Orders to ship are handled first in, first out
      orderBy: { createdAt: status === "PAID" ? "asc" : "desc" },
      take: limit,
      skip: (page - 1) * limit,
      include: { user: { select: { name: true } } },
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], where: queryFilter, _count: { _all: true } }),
  ]);

  const perStatus = Object.fromEntries(counts.map((c) => [c.status, c._count._all])) as Partial<Record<OrderStatus, number>>;
  return { data, totalPages: Math.ceil(dataCount / limit), perStatus };
}

/** The signed-in customer's orders that can still be withdrawn from. */
export async function listMyWithdrawableOrders() {
  const { id: userId } = await requireUser();
  const orders = await prisma.order.findMany({
    where: { userId, status: { in: ["PAID", "SHIPPED", "DELIVERED"] } },
    include: {
      orderItems: true,
      withdrawals: { select: { items: { select: { variantId: true, qty: true } } } },
      user: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return orders.filter((order) => canWithdraw(order)).map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    name: order.user.name,
    email: order.user.email,
    ...withdrawalBasis(order),
  }));
}

/** Withdrawals for the admin, open ones first. */
export async function listWithdrawalsForAdmin({ page, limit = PAGE_SIZE }: { page: number; limit?: number }) {
  await requireAdminUser();
  const [open, closed] = await Promise.all([
    prisma.withdrawal.count({ where: { status: { not: "REFUNDED" } } }),
    prisma.withdrawal.count({ where: { status: "REFUNDED" } }),
  ]);
  const data = await prisma.withdrawal.findMany({
    // REQUESTED and RECEIVED sort before REFUNDED (enum order)
    orderBy: [{ status: "asc" }, { requestedAt: "desc" }],
    include: { order: { select: { id: true, orderNumber: true } }, items: true },
    take: limit,
    skip: (page - 1) * limit,
  });
  return { data, open, totalPages: Math.ceil((open + closed) / limit) };
}

/** Variants running low or sold out, the emptiest first. */
export async function listLowStockForAdmin() {
  await requireAdminUser();
  return prisma.productVariant.findMany({
    where: { stock: { lte: LOW_STOCK_THRESHOLD } },
    orderBy: [{ stock: "asc" }, { sku: "asc" }],
    select: {
      id: true,
      sku: true,
      option1: true,
      option2: true,
      stock: true,
      product: { select: { id: true, name: true, brand: true } },
    },
  });
}
