import { beforeEach, describe, expect, test } from "@jest/globals";
// jest.mock is used through the global so the transform hoists it above the imports
import { db, resetDb, session, setSession } from "./support/mocks";

const sendWithdrawalConfirmation = jest.fn();
const refundCapture = jest.fn();
const getCaptureId = jest.fn();
const constructEvent = jest.fn();
const stripeApi = { refunds: { create: jest.fn() }, paymentIntents: { create: jest.fn(), retrieve: jest.fn(), cancel: jest.fn() } };

jest.mock("@/auth", () => ({ auth: jest.fn(async () => session.current), signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/db/prisma", () => ({ prisma: db }));
jest.mock("@/generated/prisma/client", () => ({ Prisma: {} }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("@/email", () => ({
  sendPurchaseReceipt: jest.fn(),
  sendWithdrawalConfirmation: (...args: unknown[]) => sendWithdrawalConfirmation(...args),
}));
jest.mock("query-string", () => ({ __esModule: true, default: {} }));
jest.mock("bcrypt-ts-edge", () => ({ hashSync: jest.fn(), compareSync: jest.fn() }));
jest.mock("@/lib/paypal", () => ({
  paypal: {
    refundCapture: (...args: unknown[]) => refundCapture(...args),
    getCaptureId: (...args: unknown[]) => getCaptureId(...args),
  },
}));
jest.mock("stripe", () => {
  const Stripe = jest.fn(() => stripeApi);
  Object.assign(Stripe, { webhooks: { constructEvent: (...args: unknown[]) => constructEvent(...args) } });
  return { __esModule: true, default: Stripe };
});

import { canWithdraw, remainingLines, withdrawalAmounts, withdrawalDeadline, type WithdrawableOrder } from "@/lib/orders/withdrawal";
import { findWithdrawableOrder, markWithdrawalReceived, refundLatePayment, submitWithdrawal } from "@/lib/actions/withdrawal.actions";
import { issueRefund, RefundError } from "@/lib/payments/refunds";
import { POST as stripeWebhook } from "@/app/api/webhooks/stripe/route";
import { NextRequest } from "next/server";

const lines = [
  { variantId: "v1", qty: 2, price: "19.95", name: "Rear light", variant: "" },
  { variantId: "v2", qty: 1, price: "42.95", name: "Marathon Plus", variant: "40-622 / Black" },
];
const base: WithdrawableOrder = {
  status: "DELIVERED",
  deliveredAt: new Date("2026-12-01T10:00:00Z"),
  shippingPrice: "3.50",
  orderItems: lines,
  withdrawals: [],
};

beforeEach(() => {
  resetDb();
  setSession(null);
  sendWithdrawalConfirmation.mockReset();
  refundCapture.mockReset();
  getCaptureId.mockReset();
  stripeApi.refunds.create.mockReset();
  process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
  jest.spyOn(console, "error").mockImplementation(() => {});
});

describe("withdrawal rules", () => {
  test("the right runs until the end of the 14th day after delivery", () => {
    expect(withdrawalDeadline("2026-12-01T10:00:00Z").toISOString()).toBe("2026-12-15T23:59:59.999Z");
    expect(canWithdraw(base, new Date("2026-12-15T22:00:00Z"))).toBe(true);
    expect(canWithdraw(base, new Date("2026-12-16T00:00:01Z"))).toBe(false);
  });

  test("it can be used before delivery, but not on unpaid or cancelled orders", () => {
    expect(canWithdraw({ ...base, status: "PAID", deliveredAt: null })).toBe(true);
    expect(canWithdraw({ ...base, status: "SHIPPED", deliveredAt: null })).toBe(true);
    expect(canWithdraw({ ...base, status: "PENDING_PAYMENT" })).toBe(false);
    expect(canWithdraw({ ...base, status: "CANCELLED" })).toBe(false);
  });

  test("items withdrawn before cannot be withdrawn again", () => {
    const after = { ...base, withdrawals: [{ items: [{ variantId: "v1", qty: 2 }] }] };
    expect(remainingLines(after).map((l) => l.variantId)).toEqual(["v2"]);
    const all = { ...base, withdrawals: [{ items: [{ variantId: "v1", qty: 2 }, { variantId: "v2", qty: 1 }] }] };
    expect(canWithdraw(all, new Date("2026-12-02T00:00:00Z"))).toBe(false);
  });

  test("part of an order refunds the items only", () => {
    expect(withdrawalAmounts(base, [{ variantId: "v1", qty: 1 }])).toMatchObject({
      itemsAmount: "19.95",
      shippingAmount: "0.00",
      total: "19.95",
      full: false,
    });
  });

  test("withdrawing everything refunds the standard shipping as well", () => {
    expect(withdrawalAmounts(base, [{ variantId: "v1", qty: 2 }, { variantId: "v2", qty: 1 }])).toMatchObject({
      itemsAmount: "82.85",
      shippingAmount: "3.50",
      total: "86.35",
      full: true,
    });
  });

  test("the withdrawal that takes the last items is the full one", () => {
    const after = { ...base, withdrawals: [{ items: [{ variantId: "v1", qty: 2 }] }] };
    expect(withdrawalAmounts(after, [{ variantId: "v2", qty: 1 }])).toMatchObject({ shippingAmount: "3.50", full: true });
  });

  test("empty, too large, repeated or unknown selections are refused", () => {
    expect(() => withdrawalAmounts(base, [{ variantId: "v1", qty: 0 }])).toThrow("Choose at least one item");
    expect(() => withdrawalAmounts(base, [{ variantId: "v1", qty: 3 }])).toThrow("cannot be withdrawn");
    expect(() => withdrawalAmounts(base, [{ variantId: "v1", qty: 1 }, { variantId: "v1", qty: 1 }])).toThrow("cannot be withdrawn");
    expect(() => withdrawalAmounts(base, [{ variantId: "nope", qty: 1 }])).toThrow("cannot be withdrawn");
  });
});

describe("declaring a withdrawal", () => {
  const order = (fields: Record<string, unknown> = {}) => ({
    id: "o1",
    orderNumber: "SPK-7KQ4M2XD",
    userId: "user-1",
    user: { name: "Anna Jansen", email: "anna@example.com" },
    status: "DELIVERED",
    deliveredAt: new Date(),
    paidAt: new Date(),
    totalPrice: "86.35",
    shippingPrice: "3.50",
    paymentMethod: "Stripe",
    stripePaymentIntentId: "pi_1",
    paymentResult: { id: "pi_1" },
    orderItems: lines,
    withdrawals: [],
    ...fields,
  });
  const declaration = {
    orderNumber: "spk-7kq4m2xd",
    email: "anna@example.com",
    name: "Anna Jansen",
    items: [{ variantId: "v1", qty: 1 }],
  };

  beforeEach(() => {
    db.order.findFirst.mockResolvedValue(order());
    db.order.findUnique.mockResolvedValue(order());
    db.withdrawal.create.mockImplementation(async (args: unknown) => ({
      id: "w1",
      requestedAt: new Date(),
      ...(args as { data: Record<string, unknown> }).data,
    }));
  });

  test("a visitor with the wrong email finds nothing and changes nothing", async () => {
    await expect(findWithdrawableOrder({ orderNumber: "SPK-7KQ4M2XD", email: "someone@example.com" })).resolves.toEqual({
      success: false,
      message: "No order that can be withdrawn matches this order number and email address",
    });
    await expect(submitWithdrawal({ ...declaration, email: "someone@example.com" })).resolves.toMatchObject({ success: false });
    expect(db.withdrawal.create).not.toHaveBeenCalled();
  });

  test("a visitor finds their order by number and email, without signing in", async () => {
    const result = await findWithdrawableOrder({ orderNumber: "spk-7kq4m2xd", email: "ANNA@example.com" });
    expect(result).toMatchObject({ success: true, order: { orderNumber: "SPK-7KQ4M2XD", shippingPrice: "3.50" } });
    expect(result.order?.lines).toHaveLength(2);
  });

  test("after delivery the withdrawal waits for the goods; the confirmation goes out at once", async () => {
    const result = await submitWithdrawal({ ...declaration, reason: "DOES_NOT_FIT" });

    expect(result).toMatchObject({ success: true, result: { needsReturn: true, refund: "after-return", total: "19.95" } });
    expect(result.message).toMatch(/^Withdrawal RET-[2-9A-HJKMNP-Z]{8} received$/);
    expect(db.$executeRaw).toHaveBeenCalled();
    expect(db.withdrawal.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ status: "REQUESTED", reason: "DOES_NOT_FIT", itemsAmount: "19.95", shippingAmount: "0.00" }),
    });
    expect(db.productVariant.updateMany).not.toHaveBeenCalled();
    expect(stripeApi.refunds.create).not.toHaveBeenCalled();
    expect(sendWithdrawalConfirmation).toHaveBeenCalledWith(
      expect.objectContaining({ to: "anna@example.com", needsReturn: true, orderNumber: "SPK-7KQ4M2XD", total: "19.95" }),
    );
  });

  test("before shipping, withdrawing everything cancels the order, frees the stock and refunds at once", async () => {
    db.order.findFirst.mockResolvedValue(order({ status: "PAID", deliveredAt: null }));
    db.order.findUnique.mockResolvedValue(order({ status: "PAID", deliveredAt: null }));
    db.order.updateMany.mockResolvedValue({ count: 1 });
    db.withdrawal.findUnique.mockResolvedValue({ id: "w1", number: "RET-X", orderId: "o1", status: "RECEIVED", itemsAmount: "82.85", shippingAmount: "3.50" });
    db.refund.findFirst.mockResolvedValue(null);
    db.refund.aggregate.mockResolvedValue({ _sum: { amount: null } });
    db.refund.create.mockResolvedValue({ id: "r1", amount: "86.35", providerRefundId: null, status: "PENDING" });
    stripeApi.refunds.create.mockResolvedValue({ id: "re_1", status: "succeeded" });
    db.refund.update.mockResolvedValue({ id: "r1", status: "SUCCEEDED" });
    db.withdrawal.updateMany.mockResolvedValue({ count: 1 });

    const result = await submitWithdrawal({ ...declaration, items: [{ variantId: "v1", qty: 2 }, { variantId: "v2", qty: 1 }] });

    expect(result).toMatchObject({ success: true, result: { needsReturn: false, refund: "issued", total: "86.35" } });
    expect(db.withdrawal.create).toHaveBeenCalledWith({ data: expect.objectContaining({ status: "RECEIVED", shippingAmount: "3.50" }) });
    expect(db.productVariant.updateMany).toHaveBeenCalledWith({ where: { id: "v1" }, data: { stock: { increment: 2 } } });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: "o1", status: "PAID" },
      data: expect.objectContaining({ status: "CANCELLED", cancelReason: "WITHDRAWN" }),
    });
    expect(stripeApi.refunds.create).toHaveBeenCalledWith(
      { payment_intent: "pi_1", amount: 8635, metadata: { orderId: "o1", refundId: "r1" } },
      { idempotencyKey: "refund-r1" },
    );
    expect(db.withdrawal.updateMany).toHaveBeenCalledWith({
      where: { id: "w1", status: "RECEIVED" },
      data: { status: "REFUNDED", refundedAt: expect.any(Date) },
    });
  });

  test("the owner, signed in, may have the confirmation sent to another address", async () => {
    setSession({ id: "user-1" });
    await expect(submitWithdrawal({ ...declaration, email: "anna.work@example.com" })).resolves.toMatchObject({ success: true });
    expect(sendWithdrawalConfirmation).toHaveBeenCalledWith(expect.objectContaining({ to: "anna.work@example.com" }));
  });

  test("after the 14 days the withdrawal is refused", async () => {
    const late = order({ deliveredAt: new Date(Date.now() - 20 * 24 * 3600_000) });
    db.order.findFirst.mockResolvedValue(late);
    db.order.findUnique.mockResolvedValue(late);
    await expect(submitWithdrawal(declaration)).resolves.toEqual({ success: false, message: "This order can no longer be withdrawn" });
    expect(db.withdrawal.create).not.toHaveBeenCalled();
  });
});

describe("returns and refunds", () => {
  const paidOrder = { id: "o1", paidAt: new Date(), totalPrice: "86.35", paymentMethod: "Stripe", stripePaymentIntentId: "pi_1", paymentResult: null };

  test("an admin records a return: stock goes back and the refund is issued", async () => {
    setSession({ id: "admin-1", role: "admin" });
    db.withdrawal.updateMany.mockResolvedValue({ count: 1 });
    db.withdrawal.findUnique
      .mockResolvedValueOnce({ id: "w1", number: "RET-X", orderId: "o1", items: [{ variantId: "v2", qty: 1 }] })
      .mockResolvedValueOnce({ id: "w1", number: "RET-X", orderId: "o1", status: "RECEIVED", itemsAmount: "42.95", shippingAmount: "0.00" });
    db.order.findUnique.mockResolvedValue({ ...paidOrder, status: "DELIVERED" });
    db.refund.findFirst.mockResolvedValue(null);
    db.refund.aggregate.mockResolvedValue({ _sum: { amount: null } });
    db.refund.create.mockResolvedValue({ id: "r2", amount: "42.95", providerRefundId: null });
    stripeApi.refunds.create.mockResolvedValue({ id: "re_2", status: "pending" });
    db.refund.update.mockResolvedValue({ id: "r2", status: "PENDING" });

    await expect(markWithdrawalReceived("w1")).resolves.toEqual({ success: true, message: "Return received and refunded" });
    expect(db.productVariant.updateMany).toHaveBeenCalledWith({ where: { id: "v2" }, data: { stock: { increment: 1 } } });
    expect(db.refund.update).toHaveBeenCalledWith({ where: { id: "r2" }, data: { providerRefundId: "re_2", status: "PENDING" } });
  });

  test("customers cannot record returns or refund payments", async () => {
    setSession({ id: "user-1" });
    await expect(markWithdrawalReceived("w1")).resolves.toMatchObject({ success: false });
    await expect(refundLatePayment("o1")).resolves.toMatchObject({ success: false });
    expect(db.withdrawal.updateMany).not.toHaveBeenCalled();
    expect(db.refund.create).not.toHaveBeenCalled();
  });

  test("refunds never add up to more than was paid", async () => {
    db.order.findUnique.mockResolvedValue(paidOrder);
    db.refund.findFirst.mockResolvedValue(null);
    db.refund.aggregate.mockResolvedValue({ _sum: { amount: "50.00" } });
    await expect(issueRefund({ orderId: "o1", amount: "40.00", reason: "WITHDRAWAL", withdrawalId: "w9" })).rejects.toBeInstanceOf(RefundError);
    expect(db.refund.create).not.toHaveBeenCalled();
    expect(stripeApi.refunds.create).not.toHaveBeenCalled();
  });

  test("a withdrawal that was already refunded is not refunded twice", async () => {
    db.order.findUnique.mockResolvedValue(paidOrder);
    db.refund.findFirst.mockResolvedValue({ id: "r1", providerRefundId: "re_1", status: "SUCCEEDED" });
    await expect(issueRefund({ orderId: "o1", amount: "19.95", reason: "WITHDRAWAL", withdrawalId: "w1" })).resolves.toMatchObject({ id: "r1" });
    expect(db.refund.create).not.toHaveBeenCalled();
    expect(stripeApi.refunds.create).not.toHaveBeenCalled();
  });

  test("a lost answer is resent under the same idempotency key", async () => {
    db.order.findUnique.mockResolvedValue(paidOrder);
    db.refund.findFirst.mockResolvedValue({ id: "r1", amount: "19.95", providerRefundId: null, status: "PENDING" });
    stripeApi.refunds.create.mockResolvedValue({ id: "re_1", status: "succeeded" });
    db.refund.update.mockResolvedValue({ id: "r1", status: "SUCCEEDED" });
    await issueRefund({ orderId: "o1", amount: "19.95", reason: "WITHDRAWAL", withdrawalId: "w1" });
    expect(stripeApi.refunds.create).toHaveBeenCalledWith(expect.anything(), { idempotencyKey: "refund-r1" });
  });

  test("a PayPal payment is refunded through its capture, with the refund id as request id", async () => {
    db.order.findUnique.mockResolvedValue({ ...paidOrder, paymentMethod: "PayPal", stripePaymentIntentId: null, paymentResult: { id: "PAYPAL-1", captureId: "CAP-1" } });
    db.refund.findFirst.mockResolvedValue(null);
    db.refund.aggregate.mockResolvedValue({ _sum: { amount: null } });
    db.refund.create.mockResolvedValue({ id: "r3", amount: "19.95", providerRefundId: null });
    refundCapture.mockResolvedValue({ id: "PP-R-1", status: "COMPLETED" });
    db.refund.update.mockResolvedValue({ id: "r3", status: "SUCCEEDED" });

    await issueRefund({ orderId: "o1", amount: "19.95", reason: "WITHDRAWAL", withdrawalId: "w1" });
    expect(refundCapture).toHaveBeenCalledWith("CAP-1", "19.95", "r3");
    expect(getCaptureId).not.toHaveBeenCalled();
    expect(db.refund.update).toHaveBeenCalledWith({ where: { id: "r3" }, data: { providerRefundId: "PP-R-1", status: "SUCCEEDED" } });
  });

  test("an admin refunds a payment that arrived after the order was cancelled", async () => {
    setSession({ id: "admin-1", role: "admin" });
    db.order.findFirst.mockResolvedValue({ status: "CANCELLED", paidAt: new Date(), totalPrice: "86.35" });
    db.order.findUnique.mockResolvedValue(paidOrder);
    db.refund.findFirst.mockResolvedValue(null);
    db.refund.aggregate.mockResolvedValue({ _sum: { amount: null } });
    db.refund.create.mockResolvedValue({ id: "r4", amount: "86.35", providerRefundId: null });
    stripeApi.refunds.create.mockResolvedValue({ id: "re_4", status: "succeeded" });
    db.refund.update.mockResolvedValue({ id: "r4", status: "SUCCEEDED" });

    await expect(refundLatePayment("o1")).resolves.toEqual({ success: true, message: "Refund issued" });
    expect(db.refund.create).toHaveBeenCalledWith({
      data: { orderId: "o1", withdrawalId: null, provider: "stripe", amount: "86.35", reason: "PAID_AFTER_CANCEL" },
    });
  });

  test("Stripe's refund updates are applied to the record", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    db.webhookEvent.findUnique.mockResolvedValue(null);
    db.refund.updateMany.mockResolvedValue({ count: 1 });
    constructEvent.mockReturnValue({ id: "evt_r", type: "refund.updated", data: { object: { id: "re_2", status: "succeeded" } } });

    const response = await stripeWebhook(
      new NextRequest("http://localhost/api/webhooks/stripe", { method: "POST", body: "{}", headers: { "stripe-signature": "sig" } }),
    );
    expect(response.status).toBe(200);
    expect(db.refund.updateMany).toHaveBeenCalledWith({ where: { providerRefundId: "re_2" }, data: { status: "SUCCEEDED" } });
  });
});
