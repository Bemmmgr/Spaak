import { beforeEach, describe, expect, test } from "@jest/globals";
// jest.mock is used through the global so the transform hoists it above the imports
import { db, resetDb, session, setSession } from "./support/mocks";

const cookieJar = { value: "cart-1" as string | undefined };

jest.mock("@/auth", () => ({ auth: jest.fn(async () => session.current), signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/db/prisma", () => ({ prisma: db }));
jest.mock("@/generated/prisma/client", () => ({ Prisma: {} }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookieJar.value ? { value: cookieJar.value } : undefined), set: jest.fn() }),
}));
jest.mock("@/email", () => ({ sendPurchaseReceipt: jest.fn() }));
jest.mock("query-string", () => ({ __esModule: true, default: {} }));
jest.mock("bcrypt-ts-edge", () => ({ hashSync: jest.fn(), compareSync: jest.fn() }));
jest.mock("@/lib/paypal", () => ({ paypal: { capturePayment: jest.fn(), createOrder: jest.fn() } }));

import { canTransition, isPaymentDue, ORDER_STATUSES, ORDER_TRANSITIONS } from "@/lib/orders/status";
import { cancelUnpaidOrder, expireUnpaidOrders, transitionOrder } from "@/lib/orders/lifecycle";
import { cancelOrder, createOrder, createPayPalOrder, deleteOrder, deliverOrder, shipOrder } from "@/lib/actions/order.actions";
import { GET as expireCron } from "@/app/api/cron/expire-orders/route";
import { NextRequest } from "next/server";

const customer = { id: "user-1" };
const admin = { id: "admin-1", role: "admin" };
const KEY = "6f1c2a8e-4b7d-4e2a-9c3f-1a2b3c4d5e6f";
const minutesFromNow = (minutes: number) => new Date(Date.now() + minutes * 60_000);

beforeEach(() => {
  resetDb();
  setSession(null);
  cookieJar.value = "cart-1";
  jest.spyOn(console, "error").mockImplementation(() => {});
});

describe("the status table", () => {
  test("an order moves forward only along the allowed paths", () => {
    expect(canTransition("PENDING_PAYMENT", "PAID")).toBe(true);
    expect(canTransition("PENDING_PAYMENT", "CANCELLED")).toBe(true);
    expect(canTransition("PAID", "SHIPPED")).toBe(true);
    expect(canTransition("SHIPPED", "DELIVERED")).toBe(true);
    expect(canTransition("CANCELLED", "PAID")).toBe(true);
    // A full withdrawal before shipping
    expect(canTransition("PAID", "CANCELLED")).toBe(true);

    expect(canTransition("PENDING_PAYMENT", "SHIPPED")).toBe(false);
    expect(canTransition("PAID", "DELIVERED")).toBe(false);
    expect(canTransition("DELIVERED", "PAID")).toBe(false);
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
  });

  test("every status has an entry and delivered is final", () => {
    expect(Object.keys(ORDER_TRANSITIONS).sort()).toEqual([...ORDER_STATUSES].sort());
    expect(ORDER_TRANSITIONS.DELIVERED).toEqual([]);
  });

  test("an order can be paid only while it is pending and inside its window", () => {
    expect(isPaymentDue({ status: "PENDING_PAYMENT", expiresAt: minutesFromNow(5) })).toBe(true);
    expect(isPaymentDue({ status: "PENDING_PAYMENT", expiresAt: minutesFromNow(-1) })).toBe(false);
    expect(isPaymentDue({ status: "PAID", expiresAt: minutesFromNow(5) })).toBe(false);
    expect(isPaymentDue({ status: "CANCELLED", expiresAt: null })).toBe(false);
  });
});

describe("transitions", () => {
  test("a change that is not allowed throws before touching the database", async () => {
    await expect(
      transitionOrder(db as never, { orderId: "o1", from: "DELIVERED", to: "PAID", actor: "admin" }),
    ).rejects.toThrow("An order cannot go from DELIVERED to PAID");
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  test("the update is conditional on the current status and logs an event", async () => {
    db.order.updateMany.mockResolvedValue({ count: 1 });
    await expect(
      transitionOrder(db as never, { orderId: "o1", from: "PAID", to: "SHIPPED", actor: "admin", data: { carrier: "PostNL" } }),
    ).resolves.toBe(true);
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "o1", status: "PAID" },
      data: { carrier: "PostNL", status: "SHIPPED" },
    });
    expect(db.orderEvent.create).toHaveBeenCalledWith({
      data: { orderId: "o1", fromStatus: "PAID", toStatus: "SHIPPED", actor: "admin", note: undefined },
    });
  });

  test("losing a race returns false and logs nothing", async () => {
    db.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      transitionOrder(db as never, { orderId: "o1", from: "PENDING_PAYMENT", to: "PAID", actor: "payment" }),
    ).resolves.toBe(false);
    expect(db.orderEvent.create).not.toHaveBeenCalled();
  });
});

describe("cancelling and expiring unpaid orders", () => {
  test("a cancelled order puts its stock back", async () => {
    db.order.findFirst.mockResolvedValue({ status: "PENDING_PAYMENT", stripePaymentIntentId: null });
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.orderItem.findMany.mockResolvedValue([{ variantId: "v1", qty: 2 }, { variantId: "v2", qty: 1 }]);

    await expect(cancelUnpaidOrder("o1", { actor: "customer", reason: "CUSTOMER" })).resolves.toBe("cancelled");
    expect(db.productVariant.updateMany).toHaveBeenCalledWith({ where: { id: "v1" }, data: { stock: { increment: 2 } } });
    expect(db.productVariant.updateMany).toHaveBeenCalledWith({ where: { id: "v2" }, data: { stock: { increment: 1 } } });
  });

  test("expiry only cancels once the window has passed, so a last-second payment wins", async () => {
    db.order.findFirst.mockResolvedValue({ status: "PENDING_PAYMENT", stripePaymentIntentId: null });
    db.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(cancelUnpaidOrder("o1", { actor: "system", reason: "EXPIRED", onlyIfExpired: true })).resolves.toBe("not-pending");
    const where = (db.order.updateMany.mock.calls[0][0] as { where: Record<string, unknown> }).where;
    expect(where).toMatchObject({ id: "o1", status: "PENDING_PAYMENT", expiresAt: { lte: expect.any(Date) } });
    expect(db.productVariant.updateMany).not.toHaveBeenCalled();
  });

  test("the sweep counts the orders it actually cancelled", async () => {
    db.order.findMany.mockResolvedValue([{ id: "o1" }, { id: "o2" }]);
    db.order.findFirst.mockResolvedValue({ status: "PENDING_PAYMENT", stripePaymentIntentId: null });
    db.order.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    db.orderItem.findMany.mockResolvedValue([]);
    await expect(expireUnpaidOrders()).resolves.toBe(1);
  });

  test("a customer cancels their own unpaid order", async () => {
    setSession(customer);
    db.order.findFirst.mockResolvedValue({ id: "o1", status: "PENDING_PAYMENT" });
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.orderItem.findMany.mockResolvedValue([]);

    await expect(cancelOrder("o1")).resolves.toEqual({ success: true, message: "Your order has been cancelled" });
    expect(db.order.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "o1", userId: "user-1" } }));
    expect(db.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "CANCELLED", cancelReason: "CUSTOMER" }) }),
    );
  });

  test("a paid order cannot be cancelled this way", async () => {
    setSession(customer);
    db.order.findFirst.mockResolvedValue({ id: "o1", status: "PAID", stripePaymentIntentId: null });
    await expect(cancelOrder("o1")).resolves.toEqual({ success: false, message: "This order can no longer be cancelled" });
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  test("starting a payment on an expired order cancels it instead", async () => {
    setSession(customer);
    db.order.findFirst.mockResolvedValue({ id: "o1", status: "PENDING_PAYMENT", expiresAt: minutesFromNow(-1) });
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.orderItem.findMany.mockResolvedValue([]);

    await expect(createPayPalOrder("o1")).resolves.toEqual({
      success: false,
      message: "The payment time for this order has run out",
    });
    expect(db.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "CANCELLED", cancelReason: "EXPIRED" }) }),
    );
  });
});

describe("checkout", () => {
  const address = { fullName: "Anna Jansen", streetAddress: "Kade 1", city: "Leiden", postalCode: "2311AA", country: "NL" };
  const items = [{ productId: "p1", variantId: "v1", name: "Rear light", variant: "", slug: "rear-light", image: "/x.jpg", price: "19.95", quantity: 2 }];
  const light = {
    id: "v1",
    productId: "p1",
    sku: "AXA-RL",
    option1: "",
    option2: "",
    price: null,
    stock: 5,
    product: { name: "Rear light", slug: "rear-light", images: ["/light.jpg"], price: "19.95", vatRate: 21 },
  };

  beforeEach(() => {
    setSession(customer);
    const cart = { id: "c1", userId: "user-1", items, itemsPrice: "39.90", shippingPrice: "0", taxPrice: "0", totalPrice: "39.90" };
    // Only the user's own cart exists, so there is nothing to merge
    db.cart.findFirst.mockImplementation(async (args: unknown) =>
      (args as { where: { userId?: string | null } }).where.userId === "user-1" ? cart : null,
    );
    db.cart.findUnique.mockResolvedValue({ items });
    db.user.findUnique.mockResolvedValue({ id: "user-1", addresses: [address], paymentMethod: "Stripe" });
    db.productVariant.findMany.mockResolvedValue([light]);
    db.productVariant.updateMany.mockResolvedValue({ count: 1 });
    db.order.findFirst.mockResolvedValue(null);
    db.order.create.mockResolvedValue({ id: "o9" });
  });

  test("placing an order takes its stock, starts the payment window and locks the cart", async () => {
    await expect(createOrder({ checkoutKey: KEY })).resolves.toMatchObject({ success: true, redirectTo: "/order/o9" });

    expect(db.$executeRaw).toHaveBeenCalled();
    expect(db.productVariant.updateMany).toHaveBeenCalledWith({ where: { id: "v1", stock: { gte: 2 } }, data: { stock: { decrement: 2 } } });
    const data = (db.order.create.mock.calls[0][0] as { data: { checkoutKey: string; expiresAt: Date } }).data;
    expect(data.checkoutKey).toBe(KEY);
    const minutes = (data.expiresAt.getTime() - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(29);
    expect(minutes).toBeLessThanOrEqual(30);
    expect(db.orderEvent.create).toHaveBeenCalledWith({
      data: { orderId: "o9", fromStatus: null, toStatus: "PENDING_PAYMENT", actor: "customer" },
    });
    expect(db.cart.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "c1" } }));
  });

  test("submitting the same checkout twice returns the first order", async () => {
    db.order.findFirst.mockResolvedValue({ id: "o9" });
    await expect(createOrder({ checkoutKey: KEY })).resolves.toMatchObject({ success: true, redirectTo: "/order/o9" });
    expect(db.order.create).not.toHaveBeenCalled();
    expect(db.cart.update).not.toHaveBeenCalled();
  });

  test("a request that waited on the cart lock finds the order the first one made", async () => {
    // Not there before the lock, there after it
    db.order.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "o9" });
    await expect(createOrder({ checkoutKey: KEY })).resolves.toMatchObject({ success: true, redirectTo: "/order/o9" });
    expect(db.order.create).not.toHaveBeenCalled();
  });

  test("stock taken by someone else in the meantime stops the order", async () => {
    db.productVariant.updateMany.mockResolvedValue({ count: 0 });
    await expect(createOrder({ checkoutKey: KEY })).resolves.toEqual({
      success: false,
      message: "Rear light has just sold out or run low. Please check your cart.",
    });
    expect(db.order.create).not.toHaveBeenCalled();
  });

  test("a checkout without a valid key is refused", async () => {
    await expect(createOrder({ checkoutKey: "not-a-key" })).resolves.toMatchObject({ success: false });
    expect(db.order.create).not.toHaveBeenCalled();
  });
});

describe("shipping and delivery", () => {
  test("an admin ships a paid order with a tracking number", async () => {
    setSession(admin);
    db.order.findFirst.mockResolvedValue({ status: "PAID" });
    db.order.updateMany.mockResolvedValue({ count: 1 });

    await expect(shipOrder("o1", { carrier: "PostNL", trackingNumber: " 3sabcd1234567 " })).resolves.toMatchObject({ success: true });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "o1", status: "PAID" },
      data: { carrier: "PostNL", trackingNumber: "3SABCD1234567", shippedAt: expect.any(Date), status: "SHIPPED" },
    });
    expect(db.orderEvent.create).toHaveBeenCalledWith({ data: expect.objectContaining({ toStatus: "SHIPPED", actor: "admin" }) });
  });

  test("an unpaid order cannot be shipped, and a paid one cannot skip to delivered", async () => {
    setSession(admin);
    db.order.findFirst.mockResolvedValue({ status: "PENDING_PAYMENT" });
    await expect(shipOrder("o1", { carrier: "DHL", trackingNumber: "JVGL0123456789" })).resolves.toEqual({
      success: false,
      message: "Only a paid order can be shipped",
    });
    db.order.findFirst.mockResolvedValue({ status: "PAID" });
    await expect(deliverOrder("o1")).resolves.toEqual({ success: false, message: "Only a shipped order can be marked delivered" });
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  test("an unknown carrier or a malformed tracking number is refused", async () => {
    setSession(admin);
    await expect(shipOrder("o1", { carrier: "Pigeon", trackingNumber: "JVGL0123456789" })).resolves.toMatchObject({ success: false });
    await expect(shipOrder("o1", { carrier: "DHL", trackingNumber: "12 34" })).resolves.toMatchObject({ success: false });
    expect(db.order.findFirst).not.toHaveBeenCalled();
  });
});

describe("deleting orders", () => {
  test("only a cancelled order without a payment can be deleted", async () => {
    setSession(admin);
    db.order.deleteMany.mockResolvedValue({ count: 0 });
    await expect(deleteOrder("o1")).resolves.toEqual({ success: false, message: "Only cancelled, unpaid orders can be deleted" });
    expect(db.order.deleteMany).toHaveBeenCalledWith({ where: { id: "o1", status: "CANCELLED", paidAt: null } });
  });
});

describe("the expiry cron route", () => {
  const call = (authorization?: string) =>
    expireCron(new NextRequest("http://localhost/api/cron/expire-orders", { headers: authorization ? { authorization } : {} }));

  beforeEach(() => {
    process.env.CRON_SECRET = "cron-secret-for-tests";
  });

  test("refuses a missing or wrong secret", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect(db.order.findMany).not.toHaveBeenCalled();
  });

  test("refuses everything when no secret is configured", async () => {
    delete process.env.CRON_SECRET;
    expect((await call("Bearer ")).status).toBe(401);
  });

  test("with the secret, expires due orders until none are left", async () => {
    db.order.findMany.mockResolvedValueOnce([{ id: "o1" }]).mockResolvedValue([]);
    db.order.findFirst.mockResolvedValue({ status: "PENDING_PAYMENT", stripePaymentIntentId: null });
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.orderItem.findMany.mockResolvedValue([]);
    const response = await call("Bearer cron-secret-for-tests");
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ expired: 1 });
  });
});
