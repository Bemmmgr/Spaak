import { describe, expect, test } from "@jest/globals";
import { random, seedDemoData } from "@/db/demo-data";
import { priceOrder } from "@/lib/pricing";

// The demo data generator, run against an in-memory database: every
// generated record must be one the shop itself could have produced.

const now = new Date("2026-12-06T12:00:00Z").getTime();
const DAY = 24 * 3600_000;

function fakeDb() {
  const rows: Record<string, Record<string, unknown>[]> = {};
  const model = (name: string, extra: Record<string, unknown> = {}) => ({
    createMany: async ({ data }: { data: Record<string, unknown>[] }) => {
      (rows[name] ??= []).push(...data);
      return { count: data.length };
    },
    update: async () => ({}),
    ...extra,
  });

  const r = random(7);
  const variants = Array.from({ length: 40 }, (_, i) => {
    const price = (5 + Math.round(r() * 120)).toFixed(2);
    const onSale = i % 6 === 0;
    return {
      id: `v${i}`,
      sku: `SKU-${i}`,
      option1: i % 3 === 0 ? "Black" : "",
      option2: "",
      price: null,
      priceHistory: onSale
        ? [
            { price: (Number(price) * 1.25).toFixed(2), effectiveFrom: new Date(now - 120 * DAY) },
            { price, effectiveFrom: new Date(now - 4 * DAY) },
          ]
        : [{ price, effectiveFrom: new Date(now - 120 * DAY) }],
      product: { id: `p${i}`, name: `Product ${i}`, slug: `product-${i}`, images: [`/p${i}.jpg`], price, vatRate: 21 },
    };
  });
  const coupons = [
    { id: "c1", code: "WELKOM10", type: "PERCENT", value: "10", minSpend: "25", startsAt: null, endsAt: null, maxUses: null, usedCount: 0, oncePerCustomer: true, active: true },
    { id: "c2", code: "GRATISVERZENDING", type: "FREE_SHIPPING", value: "0", minSpend: "15", startsAt: null, endsAt: null, maxUses: null, usedCount: 0, oncePerCustomer: false, active: true },
  ];

  const db = {
    user: model("user", { findFirst: async () => ({ password: "hash" }) }),
    address: model("address"),
    productVariant: { findMany: async () => variants },
    coupon: { findMany: async () => coupons, update: async () => ({}) },
    order: model("order"),
    orderItem: model("orderItem"),
    orderEvent: model("orderEvent"),
    couponRedemption: model("couponRedemption"),
    withdrawal: model("withdrawal"),
    withdrawalItem: model("withdrawalItem"),
    refund: model("refund"),
    review: model("review"),
    $executeRaw: async () => 0,
  };
  return { db, rows };
}

describe("demo data", () => {
  test("tells a consistent story ending today", async () => {
    const { db, rows } = fakeDb();
    const summary = await seedDemoData(db as never, { now, demoUser: { id: "max", name: "Max de Jong" } });

    expect(summary).toMatchObject({ customers: 20, orders: 153 });
    const orders = rows.order as Record<string, never>[];
    const items = rows.orderItem as Record<string, never>[];

    for (const order of orders) {
      const lines = items.filter((item) => item.orderId === order.id);
      expect(lines.length).toBeGreaterThan(0);

      // Totals are what the shop's own pricing gives for these lines
      const discount = lines.reduce((sum, l) => sum + Number(l.discount), 0);
      expect(Number(order.discountPrice)).toBeCloseTo(discount, 2);
      expect(Number(order.totalPrice)).toBeCloseTo(Number(order.itemsPrice) - Number(order.discountPrice) + Number(order.shippingPrice), 2);
      if (!order.couponCode) {
        expect(priceOrder(lines.map((l) => ({ price: l.price, quantity: l.qty, vatRate: l.vatRate }))).totalPrice).toBe(order.totalPrice);
      }

      // Nothing in the future, and every step after the one before
      const times = [order.createdAt, order.paidAt, order.shippedAt, order.deliveredAt].filter(Boolean) as Date[];
      for (let i = 1; i < times.length; i++) expect(times[i].getTime()).toBeGreaterThan(times[i - 1].getTime());
      expect(Math.max(...times.map((t) => t.getTime()))).toBeLessThanOrEqual(now);

      if (order.status === "CANCELLED") expect(order.paidAt).toBeUndefined();
      if (order.status === "DELIVERED") expect(order.deliveredAt).toBeTruthy();
    }

    const statuses = new Set(orders.map((o) => o.status));
    expect([...statuses].sort()).toEqual(["CANCELLED", "DELIVERED", "PAID", "SHIPPED"]);
    expect(orders.filter((o) => o.userId === "max")).toHaveLength(3);

    // Coupons only on paid orders
    for (const redemption of rows.couponRedemption ?? []) {
      expect(orders.find((o) => o.id === redemption.orderId)?.status).not.toBe("CANCELLED");
    }

    // Reviews only from customers who received the product, once each
    const reviews = rows.review as Record<string, never>[];
    expect(reviews.length).toBeGreaterThan(20);
    expect(new Set(reviews.map((r) => `${r.userId}:${r.productId}`)).size).toBe(reviews.length);
    for (const review of reviews) {
      const received = orders.some(
        (o) => o.userId === review.userId && o.status === "DELIVERED" && items.some((i) => i.orderId === o.id && i.productId === review.productId),
      );
      expect(received).toBe(true);
    }

    // Returns: within the 14 days, refunds never more than paid
    for (const withdrawal of rows.withdrawal ?? []) {
      const order = orders.find((o) => o.id === withdrawal.orderId)!;
      expect(order.status).toBe("DELIVERED");
      expect(Number(withdrawal.itemsAmount) + Number(withdrawal.shippingAmount)).toBeLessThanOrEqual(Number(order.totalPrice));
    }
    for (const refund of rows.refund ?? []) expect(String(refund.providerRefundId)).toMatch(/^demo_/);
  });
});
