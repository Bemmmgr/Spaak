import "server-only";
import { prisma } from "@/db/prisma";
import type { Prisma } from "@/generated/prisma/client";
import {
  canTransition,
  OrderTransitionError,
  type CancelReason,
  type OrderActor,
  type OrderStatus,
} from "./status";

// Every order status change and stock movement goes through here. A change is
// a conditional update on the current status, so two requests racing for the
// same order cannot both win; the winner writes an OrderEvent in the same
// transaction.
//
// Stock on a variant is what can still be sold: an order takes it when it is
// placed, and gives it back if the order is cancelled before payment.

// The client handed to $transaction callbacks (the extended client, minus
// the methods a transaction may not call)
type Tx = Omit<typeof prisma, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;
type StockLine = { variantId: string; qty: number };

/** Thrown inside a transaction when a line cannot be taken from stock. */
export class StockShortError extends Error {
  constructor(public readonly variantId: string) {
    super(`Not enough stock for variant ${variantId}`);
    this.name = "StockShortError";
  }
}

/**
 * Moves an order from one status to another and logs it. Returns false when
 * the order is no longer in `from` (someone else changed it first, or `where`
 * did not match); throws when the change itself is not allowed.
 */
export async function transitionOrder(
  tx: Tx,
  {
    orderId,
    from,
    to,
    actor,
    note,
    data = {},
    where = {},
  }: {
    orderId: string;
    from: OrderStatus;
    to: OrderStatus;
    actor: OrderActor;
    note?: string;
    data?: Prisma.OrderUpdateManyMutationInput;
    where?: Prisma.OrderWhereInput;
  },
): Promise<boolean> {
  if (!canTransition(from, to)) throw new OrderTransitionError(from, to);

  const { count } = await tx.order.updateMany({
    where: { ...where, id: orderId, status: from },
    data: { ...data, status: to },
  });
  if (count === 0) return false;

  await tx.orderEvent.create({ data: { orderId, fromStatus: from, toStatus: to, actor, note } });
  return true;
}

/**
 * Takes each line out of stock, never below zero. Throws StockShortError on
 * the first line that does not fit; the caller's transaction then rolls back
 * the lines already taken.
 */
export async function reserveStock(tx: Tx, lines: StockLine[]) {
  for (const line of lines) {
    const { count } = await tx.productVariant.updateMany({
      where: { id: line.variantId, stock: { gte: line.qty } },
      data: { stock: { decrement: line.qty } },
    });
    if (count === 0) throw new StockShortError(line.variantId);
  }
}

export async function releaseStock(tx: Tx, lines: StockLine[]) {
  for (const line of lines) {
    await tx.productVariant.updateMany({
      where: { id: line.variantId },
      data: { stock: { increment: line.qty } },
    });
  }
}

/**
 * Cancels an unpaid order and puts its stock back. With `onlyIfExpired` it
 * does so only once the payment window has passed, so a payment that lands
 * at the last second wins. Returns false when the order was not unpaid.
 */
export async function cancelUnpaidOrder(
  orderId: string,
  { actor, reason, onlyIfExpired = false }: { actor: OrderActor; reason: CancelReason; onlyIfExpired?: boolean },
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const cancelled = await transitionOrder(tx, {
      orderId,
      from: "PENDING_PAYMENT",
      to: "CANCELLED",
      actor,
      note: reason === "EXPIRED" ? "Payment window ran out" : undefined,
      data: { cancelledAt: now, cancelReason: reason },
      where: onlyIfExpired ? { expiresAt: { lte: now } } : {},
    });
    if (!cancelled) return false;

    const lines = await tx.orderItem.findMany({ where: { orderId }, select: { variantId: true, qty: true } });
    await releaseStock(tx, lines);
    return true;
  });
}

/**
 * Cancels unpaid orders whose payment window has passed. Runs from the cron
 * route, before a new order takes stock, and before order pages are read
 * (narrowed by `where`), so stock and statuses are current without relying on
 * the once-a-day cron. Returns how many were cancelled.
 */
export async function expireUnpaidOrders(where: Prisma.OrderWhereInput = {}, limit = 100) {
  const due = await prisma.order.findMany({
    where: { ...where, status: "PENDING_PAYMENT", expiresAt: { lte: new Date() } },
    select: { id: true },
    orderBy: { expiresAt: "asc" },
    take: limit,
  });

  let expired = 0;
  for (const { id } of due) {
    try {
      if (await cancelUnpaidOrder(id, { actor: "system", reason: "EXPIRED", onlyIfExpired: true })) expired++;
    } catch (error) {
      // One failing order must not stop the rest; the next run retries it
      console.error(`Could not expire order ${id}:`, error);
    }
  }
  return expired;
}
