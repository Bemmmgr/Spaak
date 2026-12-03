import "server-only";
import { prisma } from "@/db/prisma";
import { sendPurchaseReceipt } from "@/email";
import { CURRENCY } from "@/lib/constants";
import { amountMatches } from "@/lib/pricing";
import type { PaymentResult, ShippingAddress } from "@/types";

// Called only by verified payment paths (Stripe webhook, PayPal capture, an
// admin confirming cash on delivery). Not a Server Action, so the browser
// cannot call it.

/** Thrown when a provider reports a payment that does not match the order. */
export class PaymentMismatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentMismatchError";
  }
}

export type MarkPaidResult = "paid" | "already-paid";

/**
 * Marks an order paid and takes its items out of stock, once.
 *
 * - `payment`, when given, is what the provider says was paid; it must match
 *   the order total and currency to the cent.
 * - Only the first confirmation changes anything: the update is conditional on
 *   `isPaid = false`, so webhook retries and double clicks are harmless.
 * - Stock never goes below zero.
 */
export async function updateOrderToPaid({
  orderId,
  paymentResult,
  payment,
}: {
  orderId: string;
  paymentResult?: PaymentResult;
  payment?: { amount: string | number; currency: string };
}): Promise<MarkPaidResult> {
  const order = await prisma.order.findFirst({
    where: { id: orderId },
    include: { orderItems: true },
  });

  if (!order) throw new Error("Order not found");

  if (payment) {
    if (payment.currency.toUpperCase() !== CURRENCY) {
      throw new PaymentMismatchError(`Payment currency ${payment.currency.toUpperCase()} does not match ${CURRENCY}`);
    }
    if (!amountMatches(payment.amount, order.totalPrice)) {
      throw new PaymentMismatchError(`Paid amount ${payment.amount} does not match the order total ${order.totalPrice}`);
    }
  }

  const marked = await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, isPaid: false },
      data: { isPaid: true, paidAt: new Date(), paymentResult },
    });
    if (count === 0) return false;

    for (const item of order.orderItems) {
      const { count: taken } = await tx.productVariant.updateMany({
        where: { id: item.variantId, stock: { gte: item.qty } },
        data: { stock: { decrement: item.qty } },
      });
      if (taken === 0) {
        // The payment is already captured, so the order stays paid. Stock is
        // held at zero rather than going negative; reserving stock before
        // payment is part of the order lifecycle work.
        await tx.productVariant.updateMany({ where: { id: item.variantId }, data: { stock: 0 } });
        console.error(`Order ${orderId} was paid with too little stock for variant ${item.sku}`);
      }
    }
    return true;
  });

  if (!marked) return "already-paid";

  const updatedOrder = await prisma.order.findFirst({
    where: { id: orderId },
    include: {
      orderItems: true,
      user: { select: { name: true, email: true } },
    },
  });

  if (updatedOrder) {
    try {
      await sendPurchaseReceipt({
        order: {
          ...updatedOrder,
          shippingAddress: updatedOrder.shippingAddress as ShippingAddress,
          paymentResult: updatedOrder.paymentResult as PaymentResult,
        },
      });
    } catch (error) {
      console.error("Failed to send purchase receipt email:", error);
    }
  }

  return "paid";
}
