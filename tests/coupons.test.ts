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
jest.mock("@/email", () => ({ sendPurchaseReceipt: jest.fn(), sendWithdrawalConfirmation: jest.fn() }));
jest.mock("query-string", () => ({ __esModule: true, default: {} }));
jest.mock("bcrypt-ts-edge", () => ({ hashSync: jest.fn(), compareSync: jest.fn() }));
jest.mock("@/lib/paypal", () => ({ paypal: {} }));

import { checkCoupon, CouponError, normalizeCode, type CouponRule } from "@/lib/coupons";
import { allocateCents, priceOrder } from "@/lib/pricing";
import { withdrawalAmounts } from "@/lib/orders/withdrawal";
import { applyCoupon, createCoupon } from "@/lib/actions/coupon.actions";
import { createOrder } from "@/lib/actions/order.actions";
import { cancelUnpaidOrder } from "@/lib/orders/lifecycle";

const coupon = (fields: Partial<CouponRule> = {}): CouponRule & { id: string } => ({
  id: "c1",
  code: "WELKOM10",
  type: "PERCENT",
  value: "10",
  minSpend: "25",
  startsAt: null,
  endsAt: null,
  maxUses: null,
  usedCount: 0,
  oncePerCustomer: true,
  active: true,
  ...fields,
});

const errorKey = (run: () => void) => {
  try {
    run();
  } catch (error) {
    return (error as CouponError).key;
  }
  return "ok";
};

beforeEach(() => {
  resetDb();
  setSession(null);
  cookieJar.value = "cart-1";
  jest.spyOn(console, "error").mockImplementation(() => {});
});

describe("coupon rules", () => {
  const check = (rule: CouponRule | null, eligibleCents = 4000, customerUses = 0) =>
    errorKey(() => checkCoupon(rule, { eligibleCents, customerUses, now: new Date("2026-12-05T12:00:00Z") }));

  test("codes are compared in capitals, without spaces", () => {
    expect(normalizeCode(" welkom 10 ")).toBe("WELKOM10");
  });

  test("a valid code passes", () => {
    expect(check(coupon())).toBe("ok");
  });

  test("unknown and switched-off codes look the same", () => {
    expect(check(null)).toBe("couponNotFound");
    expect(check(coupon({ active: false }))).toBe("couponNotFound");
  });

  test("dates, total uses and once per customer are enforced", () => {
    expect(check(coupon({ startsAt: "2026-12-06T00:00:00Z" }))).toBe("couponNotStarted");
    expect(check(coupon({ endsAt: "2026-12-01T23:59:59Z" }))).toBe("couponExpired");
    expect(check(coupon({ maxUses: 100, usedCount: 100 }))).toBe("couponUsedUp");
    expect(check(coupon(), 4000, 1)).toBe("couponAlreadyUsed");
    expect(check(coupon({ oncePerCustomer: false }), 4000, 3)).toBe("ok");
  });

  test("only items not on sale count towards the minimum", () => {
    expect(check(coupon(), 0)).toBe("couponNoEligibleItems");
    expect(check(coupon(), 2499)).toBe("couponMinSpend");
    expect(check(coupon(), 2500)).toBe("ok");
  });
});

describe("pricing with a coupon", () => {
  const light = { price: "19.95", quantity: 2, vatRate: 21 };

  test("a percentage comes off the items; VAT is worked out on what is paid", () => {
    // 39.90 - 3.99 = 35.91, still free shipping; VAT 35.91 × 21/121
    expect(priceOrder([light], { type: "PERCENT", value: "10" })).toMatchObject({
      itemsPrice: "39.90",
      discountPrice: "3.99",
      shippingPrice: "0.00",
      totalPrice: "35.91",
      taxPrice: "6.23",
      lineDiscounts: ["3.99"],
    });
  });

  test("free shipping is judged on the amount after the discount", () => {
    // 32.00 - 3.20 = 28.80, below €30
    expect(priceOrder([{ price: "32.00", quantity: 1 }], { type: "PERCENT", value: "10" })).toMatchObject({
      shippingPrice: "3.50",
      totalPrice: "32.30",
    });
  });

  test("a free-shipping code removes the shipping costs only", () => {
    expect(priceOrder([{ price: "19.95", quantity: 1 }], { type: "FREE_SHIPPING", value: "0" })).toMatchObject({
      discountPrice: "0.00",
      shippingPrice: "0.00",
      totalPrice: "19.95",
    });
  });

  test("an amount off never exceeds the eligible items, and items on sale are left alone", () => {
    const result = priceOrder(
      [
        { price: "20.00", quantity: 1, onSale: true },
        { price: "4.00", quantity: 1 },
      ],
      { type: "FIXED", value: "5" },
    );
    expect(result).toMatchObject({ discountPrice: "4.00", lineDiscounts: ["0.00", "4.00"], eligibleCents: 400 });
  });

  test("the discount is split over the VAT rates by value", () => {
    // 20.00 at 21% and 5.00 at 9%, 10% off: 2.00 and 0.50. Shipping 3.50 on 22.50
    // splits 2.80 / 0.70; VAT 20.80 × 21/121 = 3.61 and 5.20 × 9/109 = 0.43
    expect(
      priceOrder(
        [
          { price: "20.00", quantity: 1, vatRate: 21 },
          { price: "5.00", quantity: 1, vatRate: 9 },
        ],
        { type: "PERCENT", value: "10" },
      ),
    ).toMatchObject({ discountPrice: "2.50", lineDiscounts: ["2.00", "0.50"], shippingPrice: "3.50", taxPrice: "4.04", totalPrice: "26.00" });
  });

  test("allocation adds up to the cent", () => {
    expect(allocateCents(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocateCents(0, [5, 5])).toEqual([0, 0]);
  });

  test("withdrawals refund what was paid after the discount, exactly over all units", () => {
    const order = {
      status: "DELIVERED" as const,
      deliveredAt: new Date(),
      shippingPrice: "0.00",
      orderItems: [{ variantId: "v1", qty: 2, price: "19.95", discount: "3.99", name: "Rear light", variant: "" }],
      withdrawals: [] as { items: { variantId: string; qty: number }[] }[],
    };
    // 35.91 paid for two: 17.96 for the first, 17.95 for the second
    expect(withdrawalAmounts(order, [{ variantId: "v1", qty: 1 }]).itemsAmount).toBe("17.96");
    order.withdrawals.push({ items: [{ variantId: "v1", qty: 1 }] });
    expect(withdrawalAmounts(order, [{ variantId: "v1", qty: 1 }]).itemsAmount).toBe("17.95");
  });
});

describe("using a coupon", () => {
  const items = [{ productId: "p1", variantId: "v1", name: "Rear light", variant: "", slug: "rear-light", image: "/x.jpg", price: "19.95", vatRate: 21, quantity: 2 }];
  const cart = { id: "c1", userId: "user-1", sessionCartId: "cart-1", items, itemsPrice: "39.90", shippingPrice: "0", taxPrice: "0", totalPrice: "39.90", couponCode: null };

  beforeEach(() => {
    setSession({ id: "user-1" });
    db.cart.findFirst.mockImplementation(async (args: unknown) =>
      (args as { where: { userId?: string | null } }).where.userId === "user-1" ? cart : null,
    );
  });

  test("a valid code is stored on the cart in capitals", async () => {
    db.coupon.findUnique.mockResolvedValue(coupon());
    db.couponRedemption.count.mockResolvedValue(0);
    await expect(applyCoupon({ code: "welkom10" })).resolves.toEqual({ success: true, message: "Discount code WELKOM10 added" });
    expect(db.cart.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { couponCode: "WELKOM10" } });
  });

  test("a code the customer already used is refused and not stored", async () => {
    db.coupon.findUnique.mockResolvedValue(coupon());
    db.couponRedemption.count.mockResolvedValue(1);
    await expect(applyCoupon({ code: "WELKOM10" })).resolves.toEqual({
      success: false,
      message: "You have already used this discount code",
    });
    expect(db.cart.update).not.toHaveBeenCalled();
  });

  describe("at checkout", () => {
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
      db.cart.findUnique.mockResolvedValue({ items, couponCode: "WELKOM10" });
      db.user.findUnique.mockResolvedValue({
        id: "user-1",
        addresses: [{ fullName: "Anna Jansen", streetAddress: "Kade 1", city: "Leiden", postalCode: "2311AA", country: "NL" }],
        paymentMethod: "Stripe",
      });
      db.productVariant.findMany.mockResolvedValue([light]);
      db.productVariant.updateMany.mockResolvedValue({ count: 1 });
      db.order.findFirst.mockResolvedValue(null);
      db.order.create.mockResolvedValue({ id: "o9" });
      db.couponRedemption.count.mockResolvedValue(0);
    });

    test("the order records the discount, each line's share and the redemption", async () => {
      db.coupon.findUnique.mockResolvedValue(coupon());

      await expect(createOrder({ checkoutKey: "6f1c2a8e-4b7d-4e2a-9c3f-1a2b3c4d5e6f" })).resolves.toMatchObject({ success: true });

      const data = (db.order.create.mock.calls[0][0] as { data: Record<string, string> }).data;
      expect(data).toMatchObject({ itemsPrice: "39.90", discountPrice: "3.99", totalPrice: "35.91", couponCode: "WELKOM10" });
      expect(db.orderItem.create).toHaveBeenCalledWith({ data: expect.objectContaining({ variantId: "v1", discount: "3.99" }) });
      expect(db.couponRedemption.create).toHaveBeenCalledWith({ data: { couponId: "c1", orderId: "o9", userId: "user-1" } });
      expect(db.coupon.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { usedCount: { increment: 1 } } });
      expect(db.cart.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ couponCode: null }) }));
    });

    test("a code that expired since it was added stops the order and sends the customer to the cart", async () => {
      db.coupon.findUnique.mockResolvedValue(coupon({ endsAt: "2026-01-01T00:00:00Z" }));

      await expect(createOrder({ checkoutKey: "6f1c2a8e-4b7d-4e2a-9c3f-1a2b3c4d5e6f" })).resolves.toEqual({
        success: false,
        message: "This discount code has expired",
        redirectTo: "/cart",
      });
      expect(db.order.create).not.toHaveBeenCalled();
      expect(db.productVariant.updateMany).not.toHaveBeenCalled();
    });
  });

  test("cancelling an unpaid order gives the code's use back", async () => {
    db.order.findFirst.mockResolvedValue({ status: "PENDING_PAYMENT", stripePaymentIntentId: null });
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.orderItem.findMany.mockResolvedValue([]);
    db.couponRedemption.findUnique.mockResolvedValue({ id: "red-1", couponId: "c1" });

    await expect(cancelUnpaidOrder("o1", { actor: "customer", reason: "CUSTOMER" })).resolves.toBe("cancelled");
    expect(db.couponRedemption.delete).toHaveBeenCalledWith({ where: { id: "red-1" } });
    expect(db.coupon.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { usedCount: { decrement: 1 } } });
  });
});

describe("admin coupons", () => {
  test("only admins create codes, and the values are checked", async () => {
    setSession({ id: "user-1" });
    await expect(createCoupon({ code: "GRATIS", type: "PERCENT", value: 100 })).resolves.toMatchObject({ success: false });
    expect(db.coupon.create).not.toHaveBeenCalled();

    setSession({ id: "admin-1", role: "admin" });
    await expect(createCoupon({ code: "TOOMUCH", type: "PERCENT", value: 150 })).resolves.toMatchObject({ success: false });
    await expect(createCoupon({ code: "x", type: "FIXED", value: 5 })).resolves.toMatchObject({ success: false });
    expect(db.coupon.create).not.toHaveBeenCalled();

    db.coupon.findUnique.mockResolvedValue(null);
    await expect(createCoupon({ code: " lente 15 ", type: "PERCENT", value: 15, minSpend: 20 })).resolves.toEqual({
      success: true,
      message: "Coupon LENTE15 created",
    });
    expect(db.coupon.create).toHaveBeenCalledWith({ data: expect.objectContaining({ code: "LENTE15", type: "PERCENT", value: 15, minSpend: 20 }) });
  });
});
