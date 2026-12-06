import "server-only";
import { prisma } from "@/db/prisma";
import { paypal } from "@/lib/paypal";
import { DEMO_PAYMENT_PREFIX } from "@/lib/constants";
import { getStripe, toCents } from "./stripe";
import type { PaymentResult } from "@/types";

// Refunds through the provider that took the payment.
//
// The Refund row is written first, inside a lock on the order, after
// checking that refunds never add up to more than was paid. Its id is then
// sent to the provider as the idempotency key (Stripe) or request id
// (PayPal), so retrying a refund whose answer was lost returns the same
// refund instead of paying twice.

export type RefundReason = "WITHDRAWAL" | "PAID_AFTER_CANCEL";
export type RefundStatus = "PENDING" | "SUCCEEDED" | "FAILED";

export class RefundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RefundError";
  }
}

/** Maps a provider's refund status onto ours. */
export function refundStatusFrom(providerStatus: string): RefundStatus {
  const status = providerStatus.toLowerCase();
  if (status === "succeeded" || status === "completed") return "SUCCEEDED";
  if (status === "failed" || status === "canceled" || status === "cancelled") return "FAILED";
  return "PENDING";
}

type PaidOrder = {
  id: string;
  paymentMethod: string;
  stripePaymentIntentId: string | null;
  paymentResult: unknown;
};

async function sendToProvider(order: PaidOrder, refund: { id: string; amount: { toString(): string } }) {
  const amount = refund.amount.toString();

  // A generated demo order: there is no real payment to refund
  const paymentId = order.stripePaymentIntentId ?? (order.paymentResult as PaymentResult | null)?.id ?? "";
  if (paymentId.startsWith(DEMO_PAYMENT_PREFIX)) {
    return { providerRefundId: `${DEMO_PAYMENT_PREFIX}refund_${refund.id}`, status: "SUCCEEDED" as const };
  }

  if (order.paymentMethod === "Stripe") {
    const result = order.paymentResult as PaymentResult | null;
    // Orders paid before intents were stored carry the intent id in paymentResult
    const intentId = order.stripePaymentIntentId ?? (result?.id?.startsWith("pi_") ? result.id : null);
    if (!intentId) throw new RefundError("No Stripe payment found for this order");

    const stripeRefund = await getStripe().refunds.create(
      { payment_intent: intentId, amount: toCents(amount), metadata: { orderId: order.id, refundId: refund.id } },
      { idempotencyKey: `refund-${refund.id}` },
    );
    return { providerRefundId: stripeRefund.id, status: refundStatusFrom(stripeRefund.status ?? "pending") };
  }

  if (order.paymentMethod === "PayPal") {
    const result = order.paymentResult as PaymentResult | null;
    if (!result?.id) throw new RefundError("No PayPal payment found for this order");
    const captureId = result.captureId ?? (await paypal.getCaptureId(result.id));
    const paypalRefund = await paypal.refundCapture(captureId, Number(amount).toFixed(2), refund.id);
    return { providerRefundId: paypalRefund.id, status: refundStatusFrom(paypalRefund.status) };
  }

  throw new RefundError(`Cannot refund payment method ${order.paymentMethod}`);
}

/**
 * True when the provider definitely refused the refund, so a new attempt may
 * be made. Anything else (a timeout, a 5xx) may have gone through: the refund
 * stays pending and a retry resends it under the same idempotency key.
 */
function isDefinitiveRefusal(error: unknown) {
  if (error instanceof RefundError) return true;
  const type = (error as { type?: string })?.type;
  return type === "StripeInvalidRequestError" || type === "StripeCardError";
}

/**
 * Refunds `amount` of an order's payment. One refund per withdrawal, and one
 * for a payment that arrived after cancellation: an earlier attempt that did
 * not fail is reused (and resent if its answer was lost), never doubled.
 */
export async function issueRefund({
  orderId,
  withdrawalId = null,
  amount,
  reason,
}: {
  orderId: string;
  withdrawalId?: string | null;
  amount: string;
  reason: RefundReason;
}) {
  const { order, refund } = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT 1 FROM "Order" WHERE "id" = ${orderId}::uuid FOR UPDATE`;
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { id: true, paidAt: true, totalPrice: true, paymentMethod: true, stripePaymentIntentId: true, paymentResult: true },
    });
    if (!order) throw new RefundError("Order not found");
    if (!order.paidAt) throw new RefundError("This order has not been paid");

    const earlier = await tx.refund.findFirst({
      where: { ...(withdrawalId ? { withdrawalId } : { orderId, reason, withdrawalId: null }), status: { not: "FAILED" } },
    });
    if (earlier) return { order, refund: earlier };

    const { _sum } = await tx.refund.aggregate({
      where: { orderId, status: { not: "FAILED" } },
      _sum: { amount: true },
    });
    const refundedCents = toCents(_sum.amount ?? 0);
    if (toCents(amount) <= 0 || refundedCents + toCents(amount) > toCents(order.totalPrice)) {
      throw new RefundError("The refund would exceed the amount paid");
    }

    const provider = order.paymentMethod === "PayPal" ? "paypal" : "stripe";
    const refund = await tx.refund.create({ data: { orderId, withdrawalId, provider, amount, reason } });
    return { order, refund };
  });

  if (refund.providerRefundId) return refund;

  try {
    const sent = await sendToProvider(order, refund);
    return await prisma.refund.update({ where: { id: refund.id }, data: sent });
  } catch (error) {
    // A refused refund no longer counts against the amount paid
    if (isDefinitiveRefusal(error)) await prisma.refund.update({ where: { id: refund.id }, data: { status: "FAILED" } });
    throw error;
  }
}

/** Applies a provider's status update (from a webhook) to our record. */
export async function updateRefundStatus(providerRefundId: string, providerStatus: string) {
  const { count } = await prisma.refund.updateMany({
    where: { providerRefundId },
    data: { status: refundStatusFrom(providerStatus) },
  });
  return count > 0;
}
