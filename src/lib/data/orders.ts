import "server-only";
import { prisma } from "@/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import { PAGE_SIZE } from "@/lib/constants";
import { converToPlainObject } from "@/lib/utils";
import { getSessionUser, requireAdminUser, requireUser } from "@/lib/auth-guard";
import { expireUnpaidOrders } from "@/lib/orders/lifecycle";
import { PAID_STATUSES } from "@/lib/orders/status";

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

  // get counts for each resource
  const ordersCount = await prisma.order.count();
  const productsCount = await prisma.product.count();
  const usersCount = await prisma.user.count();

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
    totalSales,
    latestSales,
    salesData,
  };
}

// admin orders
export async function listOrdersForAdmin({
  query = "",
  limit = PAGE_SIZE,
  page,
}: {
  query?: string;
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

  const data = await prisma.order.findMany({
    where: {
      ...queryFilter,
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    skip: (page - 1) * limit,
    include: { user: { select: { name: true } } },
  });

  const dataCount = await prisma.order.count({
    where: {
      ...queryFilter,
    },
  });

  return { data, totalPages: Math.ceil(dataCount / limit) };
}
