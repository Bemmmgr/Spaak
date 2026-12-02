import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { PaymentMismatchError, updateOrderToPaid } from "@/lib/payments/mark-order-paid";

// Stripe calls this after a payment. The signature proves the event came from
// Stripe; the amount and currency are checked against the order before it is
// marked paid. Stripe retries failed deliveries, and a repeated event changes
// nothing because an order is only marked paid once.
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

  if (event.type !== "payment_intent.succeeded") {
    return NextResponse.json({ message: `Ignored ${event.type}` });
  }

  const intent = event.data.object;
  const orderId = intent.metadata?.orderId;
  if (!orderId) {
    return NextResponse.json({ message: "Payment is not for an order" });
  }

  try {
    const result = await updateOrderToPaid({
      orderId,
      paymentResult: {
        id: intent.id,
        status: "COMPLETED",
        email_address: intent.receipt_email ?? "",
        pricePaid: (intent.amount_received / 100).toFixed(2),
      },
      payment: { amount: intent.amount_received / 100, currency: intent.currency },
    });
    return NextResponse.json({ message: result });
  } catch (error) {
    if (error instanceof PaymentMismatchError) {
      // Shown as a failed delivery in the Stripe dashboard; needs a person
      console.error(`Stripe payment ${intent.id} for order ${orderId}: ${error.message}`);
      return NextResponse.json({ message: error.message }, { status: 422 });
    }
    throw error;
  }
}
