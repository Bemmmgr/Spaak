import "server-only";
import type Stripe from "stripe";
import { updateOrderToPaid } from "./mark-order-paid";

/**
 * Marks the order of a succeeded PaymentIntent paid. Used by the webhook and
 * by the page Stripe returns the customer to, whichever comes first; the
 * second is a no-op. Throws PaymentMismatchError when the amount is wrong.
 */
export async function settleStripeIntent(intent: Stripe.PaymentIntent) {
  const orderId = intent.metadata?.orderId;
  if (!orderId || intent.status !== "succeeded") return null;

  const pricePaid = (intent.amount_received / 100).toFixed(2);
  return updateOrderToPaid({
    orderId,
    paymentResult: {
      id: intent.id,
      status: "COMPLETED",
      email_address: intent.receipt_email ?? "",
      pricePaid,
    },
    payment: { amount: pricePaid, currency: intent.currency },
  });
}
