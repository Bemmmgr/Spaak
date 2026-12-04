import { beforeEach, describe, expect, test } from "@jest/globals";
// jest.mock is used through the global so the transform hoists it above the imports
import { db, resetDb, session, setSession } from "./support/mocks";

const cookieJar = { value: "cart-1" as string | undefined };
const constructEvent = jest.fn();
const sendPurchaseReceipt = jest.fn();
const capturePayment = jest.fn();

jest.mock("@/auth", () => ({ auth: jest.fn(async () => session.current), signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/db/prisma", () => ({ prisma: db }));
jest.mock("@/generated/prisma/client", () => ({ Prisma: {} }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookieJar.value ? { value: cookieJar.value } : undefined), set: jest.fn() }),
}));
jest.mock("@/email", () => ({ sendPurchaseReceipt: (...args: unknown[]) => sendPurchaseReceipt(...args) }));
jest.mock("query-string", () => ({ __esModule: true, default: {} }));
jest.mock("bcrypt-ts-edge", () => ({ hashSync: jest.fn(), compareSync: jest.fn() }));
jest.mock("stripe", () => ({ __esModule: true, default: { webhooks: { constructEvent: (...args: unknown[]) => constructEvent(...args) } } }));
jest.mock("@/lib/paypal", () => ({ paypal: { capturePayment: (...args: unknown[]) => capturePayment(...args), createOrder: jest.fn() } }));

import { amountMatches, calcPrice, priceCartItems } from "@/lib/pricing";
import { addItemToCart } from "@/lib/actions/cart.actions";
import { approvePayPalOrder, createOrder } from "@/lib/actions/order.actions";
import { PaymentMismatchError, updateOrderToPaid } from "@/lib/payments/mark-order-paid";
import { POST as stripeWebhook } from "@/app/api/webhooks/stripe/route";
import { NextRequest } from "next/server";

const lightProduct = { name: "Rear light", slug: "rear-light", images: ["/light.jpg"], price: "19.95" };
const light = { id: "v1", productId: "p1", sku: "AXA-RL", option1: "", option2: "", price: null, stock: 5, product: lightProduct };
const tyre = {
  id: "v2",
  productId: "p2",
  sku: "SCH-MP-47",
  option1: "47-622",
  option2: "Black",
  price: "42.95",
  stock: 1,
  product: { name: "Marathon Plus", slug: "marathon-plus", images: [], price: "39.95" },
};
const order = {
  id: "o1",
  userId: "user-1",
  totalPrice: "32.94",
  isPaid: false,
  paymentResult: { id: "PAYPAL-1", status: "CREATED", email_address: "", pricePaid: "0" },
  orderItems: [{ productId: "p1", variantId: "v1", sku: "AXA-RL", qty: 2 }],
};

beforeEach(() => {
  resetDb();
  setSession(null);
  cookieJar.value = "cart-1";
  constructEvent.mockReset();
  sendPurchaseReceipt.mockReset();
  capturePayment.mockReset();
  jest.spyOn(console, "error").mockImplementation(() => {});
});

describe("pricing", () => {
  test("prices include 21% VAT: the total is items plus shipping, and the VAT inside it is shown", () => {
    // Below €30 shipping is €3.50; VAT = 23.45 × 21/121
    expect(calcPrice([{ price: "19.95", quantity: 1 }])).toEqual({ itemsPrice: "19.95", shippingPrice: "3.50", taxPrice: "4.07", totalPrice: "23.45" });
    // From €30 shipping is free
    expect(calcPrice([{ price: "19.95", quantity: 2 }])).toEqual({ itemsPrice: "39.90", shippingPrice: "0.00", taxPrice: "6.92", totalPrice: "39.90" });
    expect(calcPrice([{ price: "30.00", quantity: 1 }]).shippingPrice).toBe("0.00");
    expect(calcPrice([])).toEqual({ itemsPrice: "0.00", shippingPrice: "0.00", taxPrice: "0.00", totalPrice: "0.00" });
  });

  test("with mixed VAT rates, shipping is split over the rates by value", () => {
    // 20.00 at 21% and 5.00 at 9%; shipping 3.50 splits 2.80 / 0.70
    // VAT: 22.80 × 21/121 = 3.96 and 5.70 × 9/109 = 0.47
    expect(calcPrice([{ price: "20.00", quantity: 1, vatRate: 21 }, { price: "5.00", quantity: 1, vatRate: 9 }])).toEqual({
      itemsPrice: "25.00",
      shippingPrice: "3.50",
      taxPrice: "4.43",
      totalPrice: "28.50",
    });
  });

  test("cart lines are rebuilt from the catalogue, whatever the cart says", () => {
    const [line] = priceCartItems([{ variantId: "v1", name: "Rear light", quantity: 2 }], [light]);
    expect(line).toEqual({
      productId: "p1",
      variantId: "v1",
      name: "Rear light",
      variant: "",
      slug: "rear-light",
      image: "/light.jpg",
      price: "19.95",
      vatRate: 21,
      quantity: 2,
    });
  });

  test("a variant with its own price overrides the product price and is labelled by its options", () => {
    const [line] = priceCartItems([{ variantId: "v2", name: "Marathon Plus", quantity: 1 }], [tyre]);
    expect(line).toMatchObject({ variant: "47-622 / Black", price: "42.95" });
  });

  test("missing products and short stock stop the order", () => {
    expect(() => priceCartItems([{ variantId: "gone", name: "Old bell", quantity: 1 }], [light])).toThrow("Old bell is no longer available");
    expect(() => priceCartItems([{ variantId: "v1", name: "Rear light", quantity: 6 }], [light])).toThrow("Only 5 of Rear light left in stock");
    expect(() => priceCartItems([{ variantId: "v2", name: "Marathon Plus", quantity: 2 }], [tyre])).toThrow(
      "Only 1 of Marathon Plus, 47-622 / Black left in stock",
    );
  });

  test("payment amounts are compared to the cent", () => {
    expect(amountMatches("10.10", 10.1)).toBe(true);
    expect(amountMatches(10.09, "10.10")).toBe(false);
  });
});

describe("the browser cannot set prices", () => {
  test("adding to cart stores the catalogue price, not the one sent", async () => {
    db.productVariant.findUnique.mockResolvedValue(light);
    db.cart.findFirst.mockResolvedValue(null);
    db.cart.create.mockResolvedValue({});

    // A tampered request may carry a price; only the variant and quantity are read
    const result = await addItemToCart({ variantId: "v1", quantity: 1, price: "0.01" } as Parameters<typeof addItemToCart>[0]);

    expect(result.success).toBe(true);
    const created = (db.cart.create.mock.calls[0][0] as { data: { items: { price: string }[]; itemsPrice: string } }).data;
    expect(created.items[0].price).toBe("19.95");
    expect(created.itemsPrice).toBe("19.95");
  });

  test("an order is priced from the catalogue, not from the stored cart", async () => {
    setSession({ id: "user-1" });
    db.cart.findFirst.mockImplementation(async (args: unknown) => {
      const where = (args as { where: { userId?: string | null } }).where;
      return where.userId === "user-1"
        ? { id: "c1", userId: "user-1", items: [{ productId: "p1", variantId: "v1", name: "Rear light", variant: "", slug: "rear-light", image: "/x.jpg", price: "0.01", quantity: 2 }], itemsPrice: "0.02", shippingPrice: "0", taxPrice: "0", totalPrice: "0.02" }
        : null;
    });
    db.user.findUnique.mockResolvedValue({ id: "user-1", address: { fullName: "Anna Jansen", streetAddress: "Kade 1", city: "Leiden", postalCode: "2311AA", country: "NL" }, paymentMethod: "Stripe" });
    db.productVariant.findMany.mockResolvedValue([light]);
    db.order.create.mockResolvedValue({ id: "o9" });

    const result = await createOrder();

    expect(result).toMatchObject({ success: true, redirectTo: "/order/o9" });
    const data = (db.order.create.mock.calls[0][0] as { data: { itemsPrice: string; totalPrice: string } }).data;
    expect(data.itemsPrice).toBe("39.90");
    expect(data.totalPrice).toBe("39.90");
    expect((data as unknown as { orderNumber: string }).orderNumber).toMatch(/^SPK-[2-9A-HJKMNP-Z]{8}$/);
    expect(db.orderItem.create).toHaveBeenCalledWith({ data: expect.objectContaining({ variantId: "v1", sku: "AXA-RL", price: "19.95", vatRate: 21, qty: 2 }) });
  });
});

describe("marking an order paid", () => {
  beforeEach(() => {
    db.order.findFirst.mockResolvedValue(order);
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.productVariant.updateMany.mockResolvedValue({ count: 1 });
  });

  test("a matching payment marks the order paid, takes stock and sends one receipt", async () => {
    await expect(updateOrderToPaid({ orderId: "o1", payment: { amount: "32.94", currency: "eur" } })).resolves.toBe("paid");
    expect(db.order.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "o1", isPaid: false } }));
    expect(db.productVariant.updateMany).toHaveBeenCalledWith({ where: { id: "v1", stock: { gte: 2 } }, data: { stock: { decrement: 2 } } });
    expect(sendPurchaseReceipt).toHaveBeenCalledTimes(1);
  });

  test("a wrong amount or currency changes nothing", async () => {
    await expect(updateOrderToPaid({ orderId: "o1", payment: { amount: "32", currency: "EUR" } })).rejects.toBeInstanceOf(PaymentMismatchError);
    await expect(updateOrderToPaid({ orderId: "o1", payment: { amount: "32.94", currency: "USD" } })).rejects.toThrow("Payment currency USD does not match EUR");
    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.productVariant.updateMany).not.toHaveBeenCalled();
  });

  test("a repeated confirmation changes nothing and sends no second receipt", async () => {
    db.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(updateOrderToPaid({ orderId: "o1", payment: { amount: "32.94", currency: "EUR" } })).resolves.toBe("already-paid");
    expect(db.productVariant.updateMany).not.toHaveBeenCalled();
    expect(sendPurchaseReceipt).not.toHaveBeenCalled();
  });

  test("stock never goes below zero", async () => {
    db.productVariant.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
    await expect(updateOrderToPaid({ orderId: "o1" })).resolves.toBe("paid");
    expect(db.productVariant.updateMany).toHaveBeenLastCalledWith({ where: { id: "v1" }, data: { stock: 0 } });
  });
});

describe("PayPal capture", () => {
  test("an order is not marked paid when PayPal captured a different amount", async () => {
    setSession({ id: "user-1" });
    db.order.findFirst.mockResolvedValue(order);
    capturePayment.mockResolvedValue({
      id: "PAYPAL-1",
      status: "COMPLETED",
      payer: { email_address: "a@example.com" },
      purchase_units: [{ payments: { captures: [{ amount: { value: "1.00", currency_code: "EUR" } }] } }],
    });

    const result = await approvePayPalOrder("o1", { orderID: "PAYPAL-1" });

    expect(result.success).toBe(false);
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });
});

describe("Stripe webhook", () => {
  const post = (body = "{}") =>
    stripeWebhook(new NextRequest("http://localhost/api/webhooks/stripe", { method: "POST", body, headers: { "stripe-signature": "sig" } }));
  const succeeded = (amount: number) => ({
    type: "payment_intent.succeeded",
    data: { object: { id: "pi_1", amount_received: amount, currency: "eur", receipt_email: null, metadata: { orderId: "o1" } } },
  });

  beforeEach(() => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    db.order.findFirst.mockResolvedValue(order);
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.productVariant.updateMany.mockResolvedValue({ count: 1 });
  });

  test("rejects a request whose signature does not verify", async () => {
    constructEvent.mockImplementation(() => {
      throw new Error("bad signature");
    });
    expect((await post()).status).toBe(400);
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  test("marks the order paid when the amount matches, in cents", async () => {
    constructEvent.mockReturnValue(succeeded(3294));
    const response = await post();
    expect(response.status).toBe(200);
    expect(db.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ paymentResult: expect.objectContaining({ pricePaid: "32.94" }) }) }),
    );
  });

  test("reports a mismatched amount as a failed delivery and changes nothing", async () => {
    constructEvent.mockReturnValue(succeeded(100));
    expect((await post()).status).toBe(422);
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  test("ignores other events", async () => {
    constructEvent.mockReturnValue({ type: "charge.refunded", data: { object: {} } });
    expect((await post()).status).toBe(200);
    expect(db.order.findFirst).not.toHaveBeenCalled();
  });
});
