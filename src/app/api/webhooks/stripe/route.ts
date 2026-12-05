import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/db/prisma";
import { PaymentMismatchError } from "@/lib/payments/mark-order-paid";
import { settleStripeIntent } from "@/lib/payments/stripe-settle";
import { logOrderNote } from "@/lib/orders/lifecycle";
import { updateRefundStatus } from "@/lib/payments/refunds";

// Stripe calls this when a payment changes. The signature proves the event
// came from Stripe. Each event is recorded once it has been handled, so a
// redelivery is skipped; an event that failed is not recorded, so Stripe's
// retry handles it again. The handlers are idempotent as well, which covers
// two deliveries of the same event arriving at once.

/** The events this route acts on; anything else is acknowledged and ignored. */
const HANDLED = new Set([
  "payment_intent.succeeded",
  "payment_intent.processing",
  "payment_intent.payment_failed",
  // A refund can take days (iDEAL | Wero refunds go back by bank transfer)
  "refund.updated",
  "charge.refund.updated",
]);

async function alreadyHandled(eventId: string) {
  return Boolean(await prisma.webhookEvent.findUnique({ where: { id: eventId } }));
}

async function markHandled(event: Stripe.Event) {
  // skipDuplicates: a parallel delivery of the same event may have recorded it first
  await prisma.webhookEvent.createMany({
    data: [{ id: event.id, provider: "stripe", type: event.type }],
    skipDuplicates: true,
  });
}

export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json({ message: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = Stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return NextResponse.json({ message: "Invalid signature" }, { status: 400 });
  }

  if (!HANDLED.has(event.type)) {
    return NextResponse.json({ message: `Ignored ${event.type}` });
  }
  if (await alreadyHandled(event.id)) {
    return NextResponse.json({ message: "Already handled" });
  }

  if (event.type === "refund.updated" || event.type === "charge.refund.updated") {
    const refund = event.data.object as Stripe.Refund;
    const known = await updateRefundStatus(refund.id, refund.status ?? "pending");
    await markHandled(event);
    return NextResponse.json({ message: known ? `Refund ${refund.status}` : "Unknown refund" });
  }

  const intent = event.data.object as Stripe.PaymentIntent;
  const orderId = intent.metadata?.orderId;
  if (!orderId) {
    await markHandled(event);
    return NextResponse.json({ message: "Payment is not for an order" });
  }

  let result: string;
  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        result = (await settleStripeIntent(intent)) ?? "not-succeeded";
        break;
      case "payment_intent.processing":
        // A slow confirmation: the order stays unpaid but will not expire
        // while Stripe still says processing (see cancelUnpaidOrder)
        await logOrderNote(orderId, "payment", `Payment processing (${intent.payment_method_types.join(", ")})`);
        result = "noted";
        break;
      default: {
        // The customer can try again until the payment window ends
        const code = intent.last_payment_error?.code ?? intent.last_payment_error?.type ?? "unknown";
        await logOrderNote(orderId, "payment", `Payment attempt failed: ${code}`);
        result = "noted";
      }
    }
  } catch (error) {
    if (error instanceof PaymentMismatchError) {
      // Shown as a failed delivery in the Stripe dashboard; needs a person
      console.error(`Stripe payment ${intent.id} for order ${orderId}: ${error.message}`);
      return NextResponse.json({ message: error.message }, { status: 422 });
    }
    throw error;
  }

  await markHandled(event);
  return NextResponse.json({ message: result });
}
