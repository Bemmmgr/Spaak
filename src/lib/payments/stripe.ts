import "server-only";
import Stripe from "stripe";
import { prisma } from "@/db/prisma";
import { CURRENCY } from "@/lib/constants";

// Stripe PaymentIntents for orders. The Payment Element shows the methods
// enabled in the Stripe Dashboard (dynamic payment methods), so iDEAL | Wero,
// cards with 3D Secure and later Wero need no code change. Only methods that
// confirm within minutes belong there: an unpaid order is cancelled after
// its payment window, and a slow method (SEPA Direct Debit, bank transfer)
// would outlive it.

let client: Stripe | undefined;

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  return (client ??= new Stripe(key));
}

/** Euros (as stored, two decimals) to the cents Stripe works in. */
export function toCents(amount: string | number | { toString(): string }) {
  return Math.round(Number(amount.toString()) * 100);
}

/** Statuses in which the customer can still complete the payment. */
const PAYABLE: ReadonlySet<Stripe.PaymentIntent.Status> = new Set([
  "requires_payment_method",
  "requires_confirmation",
  "requires_action",
]);

export function isPayable(intent: Stripe.PaymentIntent) {
  return PAYABLE.has(intent.status);
}

/**
 * The order's PaymentIntent: made the first time the customer pays, then
 * reused, so reloading the page or retrying after a failed attempt does not
 * leave a trail of unused intents. Two simultaneous first clicks send the same
 * idempotency key, so Stripe returns one intent to both.
 */
export async function paymentIntentForOrder(order: {
  id: string;
  orderNumber: string;
  totalPrice: string | number | { toString(): string };
  stripePaymentIntentId: string | null;
}) {
  const stripe = getStripe();
  if (order.stripePaymentIntentId) return stripe.paymentIntents.retrieve(order.stripePaymentIntentId);

  const intent = await stripe.paymentIntents.create(
    {
      amount: toCents(order.totalPrice),
      currency: CURRENCY.toLowerCase(),
      automatic_payment_methods: { enabled: true },
      description: `Spaak order ${order.orderNumber}`,
      metadata: { orderId: order.id, orderNumber: order.orderNumber },
    },
    { idempotencyKey: `order-${order.id}-payment-intent` },
  );

  await prisma.order.updateMany({
    where: { id: order.id, stripePaymentIntentId: null },
    data: { stripePaymentIntentId: intent.id },
  });
  return intent;
}

/**
 * Cancels an intent so it can no longer be paid. Returns false when the
 * customer is already paying (processing) or has paid: then the order must
 * not be cancelled, and the webhook will settle it.
 */
export async function cancelPaymentIntent(intentId: string) {
  const stripe = getStripe();
  try {
    await stripe.paymentIntents.cancel(intentId);
    return true;
  } catch {
    // Not cancellable: find out whether it is already cancelled or under way
    const intent = await stripe.paymentIntents.retrieve(intentId);
    return intent.status === "canceled";
  }
}
