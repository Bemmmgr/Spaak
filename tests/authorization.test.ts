import { beforeEach, describe, expect, test } from "@jest/globals";
// jest.mock is used through the global so the transform hoists it above the imports
import { db, resetDb, session, setSession } from "./support/mocks";

jest.mock("@/auth", () => ({
  auth: jest.fn(async () => session.current),
  signIn: jest.fn(),
  signOut: jest.fn(),
}));
jest.mock("@/db/prisma", () => ({ prisma: db }));
jest.mock("@/generated/prisma/client", () => ({ Prisma: {} }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("@/email", () => ({ sendPurchaseReceipt: jest.fn() }));
jest.mock("query-string", () => ({ __esModule: true, default: {} }));
jest.mock("bcrypt-ts-edge", () => ({ hashSync: jest.fn(), compareSync: jest.fn() }));

import { deleteUser, updateProfile, updateUser } from "@/lib/actions/user.actions";
import { saveAddress } from "@/lib/actions/address.actions";
import { createProduct, deleteProduct, setProductArchived, updateProduct } from "@/lib/actions/product.actions";
import { createPayPalOrder, deleteOrder, deliverOrder, shipOrder } from "@/lib/actions/order.actions";
import { getOrderForViewer, getOrderSummary, listLowStockForAdmin, listOrdersForAdmin } from "@/lib/data/orders";
import { getUserForAdmin, listUsersForAdmin } from "@/lib/data/users";

const customer = { id: "user-1" };
const admin = { id: "admin-1", role: "admin" };

const product = {
  name: "Rear light",
  slug: "rear-light",
  categoryId: "rear-lights",
  brand: "AXA",
  description: "A light",
  images: ["/a.jpg"],
  isFeatured: false,
  banner: null,
  price: "19.95",
  variants: [{ sku: "AXA-RL", option1: "", option2: "", price: "", stock: 5 }],
  specs: [],
};

beforeEach(() => {
  resetDb();
  setSession(null);
});

describe("account actions require a signed-in user", () => {
  test("an anonymous profile update changes nothing", async () => {
    const result = await updateProfile({ name: "Mallory", email: "m@example.com" });
    expect(result).toEqual({ success: false, message: "Please sign in to continue" });
    expect(db.user.update).not.toHaveBeenCalled();
    expect(db.user.findFirst).not.toHaveBeenCalled();
  });

  test("a profile update writes only to the signed-in user", async () => {
    setSession(customer);
    db.user.update.mockResolvedValue({});
    await expect(updateProfile({ name: "Anna", email: "ignored@example.com" })).resolves.toHaveProperty("success", true);
    expect(db.user.update).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { name: "Anna" } });
  });

  test("an anonymous address update changes nothing", async () => {
    const result = await saveAddress({ fullName: "Anna", streetAddress: "Kade 1", city: "Leiden", postalCode: "2311AA", country: "NL" });
    expect(result.success).toBe(false);
    expect(db.address.create).not.toHaveBeenCalled();
  });
});

describe("admin actions refuse everyone else", () => {
  const attempts: [string, () => Promise<{ success: boolean }>][] = [
    ["delete a user", () => deleteUser("user-2")],
    ["change a role", () => updateUser({ id: "user-2", name: "Bob", email: "b@example.com", role: "admin" })],
    ["create a product", () => createProduct(product as never)],
    ["update a product", () => updateProduct({ ...product, id: "p1" } as never)],
    ["delete a product", () => deleteProduct("p1")],
    ["archive a product", () => setProductArchived("p1", true)],
    ["delete an order", () => deleteOrder("o1")],
    ["mark an order delivered", () => deliverOrder("o1")],
    ["ship an order", () => shipOrder("o1", { carrier: "PostNL", trackingNumber: "3SABCD1234567" })],
  ];

  test.each(attempts)("a customer cannot %s", async (_, attempt) => {
    setSession(customer);
    const result = await attempt();
    expect(result.success).toBe(false);
    for (const model of [db.user, db.product, db.order]) {
      expect(model.update).not.toHaveBeenCalled();
      expect(model.updateMany).not.toHaveBeenCalled();
      expect(model.delete).not.toHaveBeenCalled();
      expect(model.deleteMany).not.toHaveBeenCalled();
      expect(model.create).not.toHaveBeenCalled();
    }
  });

  test.each(attempts)("an anonymous visitor cannot %s", async (_, attempt) => {
    expect((await attempt()).success).toBe(false);
    expect(db.user.delete).not.toHaveBeenCalled();
    expect(db.order.deleteMany).not.toHaveBeenCalled();
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });
});

describe("admin user management", () => {
  beforeEach(() => setSession(admin));

  test("an admin cannot delete their own account or drop their own admin role", async () => {
    await expect(deleteUser("admin-1")).resolves.toMatchObject({ success: false, message: "You cannot delete your own account" });
    await expect(updateUser({ id: "admin-1", name: "Ada", email: "a@example.com", role: "user" })).resolves.toMatchObject({
      success: false,
      message: "You cannot remove your own admin role",
    });
    expect(db.user.delete).not.toHaveBeenCalled();
    expect(db.user.update).not.toHaveBeenCalled();
  });

  test("roles are limited to the known ones", async () => {
    const result = await updateUser({ id: "user-2", name: "Bob", email: "b@example.com", role: "owner" });
    expect(result.success).toBe(false);
    expect(db.user.update).not.toHaveBeenCalled();
  });

  test("an admin can change another user's role", async () => {
    db.user.update.mockResolvedValue({});
    await expect(updateUser({ id: "user-2", name: "Bob", email: "b@example.com", role: "admin" })).resolves.toHaveProperty("success", true);
    expect(db.user.update).toHaveBeenCalledWith({ where: { id: "user-2" }, data: { name: "Bob", role: "admin" } });
  });

  test("updating a product that does not exist is reported", async () => {
    db.product.findFirst.mockResolvedValue(null);
    await expect(updateProduct({ ...product, id: "missing" } as never)).resolves.toMatchObject({
      success: false,
      message: "Product not found",
    });
    expect(db.product.update).not.toHaveBeenCalled();
  });

  test("a product whose variants break its category's option rules is refused", async () => {
    db.category.findUnique.mockResolvedValue({ option1Label: "size", option2Label: null, _count: { children: 0 } });
    await expect(createProduct(product as never)).resolves.toMatchObject({ success: false, message: "Every variant needs a size" });
    expect(db.product.create).not.toHaveBeenCalled();
  });

  test("products go into a subcategory, not a top-level category", async () => {
    db.category.findUnique.mockResolvedValue({ option1Label: null, option2Label: null, _count: { children: 3 } });
    await expect(createProduct(product as never)).resolves.toMatchObject({ success: false, message: "Choose a subcategory" });
    expect(db.product.create).not.toHaveBeenCalled();
  });
});

describe("orders are visible to their owner and admins only", () => {
  const order = { id: "o1", userId: "user-1", orderItems: [], user: { name: "Anna", email: "a@example.com" } };

  test.each([
    ["the owner", customer, true],
    ["an admin", admin, true],
    ["another customer", { id: "user-2" }, false],
    ["an anonymous visitor", null, false],
  ] as const)("%s", async (_, viewer, visible) => {
    setSession(viewer);
    db.order.findFirst.mockResolvedValue(order);
    const result = await getOrderForViewer("o1");
    expect(result === null).toBe(!visible);
  });

  test("a customer cannot start a PayPal payment for someone else's order", async () => {
    setSession({ id: "user-2" });
    db.order.findFirst.mockResolvedValue(null);
    await expect(createPayPalOrder("o1")).resolves.toMatchObject({ success: false, message: "Order not found" });
    expect(db.order.findFirst).toHaveBeenCalledWith({ where: { id: "o1", userId: "user-2" } });
  });
});

describe("admin reads", () => {
  test("customers cannot list users, list orders or read the sales summary", async () => {
    setSession(customer);
    await expect(listUsersForAdmin({ page: 1 })).rejects.toThrow("Only admins can do this");
    await expect(getUserForAdmin("user-2")).rejects.toThrow("Only admins can do this");
    await expect(listOrdersForAdmin({ page: 1 })).rejects.toThrow("Only admins can do this");
    await expect(getOrderSummary()).rejects.toThrow("Only admins can do this");
  });

  test("user lists never select the password hash", async () => {
    setSession(admin);
    db.user.findMany.mockResolvedValue([]);
    db.user.count.mockResolvedValue(0);
    await listUsersForAdmin({ page: 1 });
    const select = (db.user.findMany.mock.calls[0][0] as { select: Record<string, boolean> }).select;
    expect(select).not.toHaveProperty("password");
    expect(select).toMatchObject({ id: true, email: true, role: true });
  });
});

describe("validation messages", () => {
  test("a Zod validation error comes back as a readable message", async () => {
    setSession(customer);
    const result = await updateProfile({ name: "A", email: "a@example.com" });
    expect(result).toEqual({ success: false, message: "Name must be at least 3 characters" });
  });
});

describe("sales summary", () => {
  test("counts paid orders only", async () => {
    setSession(admin);
    db.order.count.mockResolvedValue(3);
    db.product.count.mockResolvedValue(10);
    db.user.count.mockResolvedValue(4);
    db.order.aggregate.mockResolvedValue({ _sum: { totalPrice: "100.00" } });
    db.$queryRaw.mockResolvedValue([]);
    db.order.findMany.mockResolvedValue([]);

    await getOrderSummary();

    expect(db.order.aggregate).toHaveBeenCalledWith({
      where: { status: { in: ["PAID", "SHIPPED", "DELIVERED"] } },
      _sum: { totalPrice: true },
    });
    const sql = (db.$queryRaw.mock.calls[0][0] as string[]).join("?");
    expect(sql).toContain(`WHERE "status" IN ('PAID', 'SHIPPED', 'DELIVERED')`);
  });
});

describe("fulfilment", () => {
  test("the shipping queue lists paid orders, oldest first, with counts per status", async () => {
    setSession(admin);
    db.order.findMany.mockResolvedValue([]);
    db.order.count.mockResolvedValue(0);
    db.order.groupBy.mockResolvedValue([{ status: "PAID", _count: { _all: 4 } }, { status: "DELIVERED", _count: { _all: 20 } }]);

    const result = await listOrdersForAdmin({ page: 1, status: "PAID" });

    expect(db.order.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { status: "PAID" }, orderBy: { createdAt: "asc" } }),
    );
    expect(result.perStatus).toEqual({ PAID: 4, DELIVERED: 20 });
  });

  test("the dashboard counts what is waiting: orders to ship, open returns, low stock", async () => {
    setSession(admin);
    db.order.count.mockResolvedValue(3);
    db.withdrawal.count.mockResolvedValue(2);
    db.productVariant.count.mockResolvedValue(7);
    db.order.aggregate.mockResolvedValue({ _sum: { totalPrice: "100.00" } });
    db.$queryRaw.mockResolvedValue([]);

    const summary = await getOrderSummary();

    expect(summary).toMatchObject({ toShip: 3, openReturns: 2, lowStock: 7 });
    expect(db.withdrawal.count).toHaveBeenCalledWith({ where: { status: { in: ["REQUESTED", "RECEIVED"] } } });
    expect(db.productVariant.count).toHaveBeenCalledWith({ where: { stock: { lte: 5 } } });
  });

  test("customers cannot see the low-stock list", async () => {
    setSession(customer);
    await expect(listLowStockForAdmin()).rejects.toThrow("Only admins can do this");
  });
});
