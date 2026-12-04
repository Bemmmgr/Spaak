import "server-only";
import { prisma } from "@/db/prisma";
import { sendPurchaseReceipt } from "@/email";
import { CURRENCY } from "@/lib/constants";
import { amountMatches } from "@/lib/pricing";
import { reserveStock, StockShortError, transitionOrder } from "@/lib/orders/lifecycle";
import type { OrderStatus } from "@/lib/orders/status";
import type { PaymentResult, ShippingAddress } from "@/types";

// Called only by verified payment paths (Stripe webhook, PayPal capture). Not
// a Server Action, so the browser cannot call it.

/** Thrown when a provider reports a payment that does not match the order. */
export class PaymentMismatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentMismatchError";
  }
}

/**
 * - `paid`: the order was waiting for payment and is now paid.
 * - `already-paid`: a repeat of a confirmation that was already handled.
 * - `paid-after-cancel`: the order had been cancelled (usually expired); its
 *   stock was still there, so it was taken again and the order is paid.
 * - `refund-needed`: the order had been cancelled and the stock is gone. The
 *   payment is recorded on the cancelled order so it can be refunded.
 */
export type MarkPaidResult = "paid" | "already-paid" | "paid-after-cancel" | "refund-needed";

/**
 * Marks an order paid, once.
 *
 * - `payment`, when given, is what the provider says was paid; it must match
 *   the order total and currency to the cent.
 * - The change is conditional on the order's status, so webhook retries and
 *   double clicks are harmless.
 * - Stock was taken when the order was placed, so paying moves no stock,
 *   except for a late payment on a cancelled order.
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

  const paidAt = new Date();
  const result = await settlePayment(order, paidAt, paymentResult);
  if (result === "already-paid" || result === "refund-needed") return result;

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

  return result;
}

async function settlePayment(
  order: { id: string; status: OrderStatus; orderNumber: string; orderItems: { variantId: string; qty: number }[] },
  paidAt: Date,
  paymentResult: PaymentResult | undefined,
): Promise<MarkPaidResult> {
  const paid = await prisma.$transaction((tx) =>
    transitionOrder(tx, {
      orderId: order.id,
      from: "PENDING_PAYMENT",
      to: "PAID",
      actor: "payment",
      data: { paidAt, paymentResult },
    }),
  );
  if (paid) return "paid";
  if (order.status !== "CANCELLED") return "already-paid";

  // The money arrived after the order was cancelled. Fulfil it if the stock
  // can be taken again; `paidAt: null` makes a repeated webhook a no-op.
  try {
    const revived = await prisma.$transaction(async (tx) => {
      const changed = await transitionOrder(tx, {
        orderId: order.id,
        from: "CANCELLED",
        to: "PAID",
        actor: "payment",
        note: "Paid after cancellation; stock taken again",
        data: { paidAt, paymentResult, cancelledAt: null, cancelReason: null },
        where: { paidAt: null },
      });
      if (changed) await reserveStock(tx, order.orderItems);
      return changed;
    });
    return revived ? "paid-after-cancel" : "already-paid";
  } catch (error) {
    if (!(error instanceof StockShortError)) throw error;
  }

  // Stock is gone: keep the order cancelled and record the payment for a refund
  const recorded = await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: "CANCELLED", paidAt: null },
      data: { paidAt, paymentResult },
    });
    if (count === 0) return false;
    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        fromStatus: "CANCELLED",
        toStatus: "CANCELLED",
        actor: "payment",
        note: "Paid after cancellation; out of stock, refund needed",
      },
    });
    return true;
  });
  if (!recorded) return "already-paid";

  console.error(`Order ${order.orderNumber} was paid after cancellation and is out of stock: refund needed`);
  return "refund-needed";
}
