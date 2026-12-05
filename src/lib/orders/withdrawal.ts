// Rules for the statutory right of withdrawal (herroepingsrecht). Pure, so
// the order page, the withdraw form and the tests share them.
//
// - The right runs from the order until the 14th day after delivery, so it
//   can also be used before the parcel arrives.
// - A customer may withdraw from part of an order; each line can be
//   withdrawn up to the quantity not withdrawn before.
// - The refund is what was paid for the withdrawn items: the price minus
//   their share of any coupon discount. When a withdrawal leaves nothing of
//   the order, the shipping paid is refunded too. Return shipping is the
//   customer's.

import { WITHDRAWAL_DAYS } from "@/lib/constants";
import type { OrderStatus } from "./status";

type Money = string | number | { toString(): string };

export type WithdrawableOrder = {
  status: OrderStatus;
  deliveredAt: Date | string | null;
  shippingPrice: Money;
  orderItems: { variantId: string; qty: number; price: Money; name: string; variant: string; discount?: Money }[];
  withdrawals: { items: { variantId: string; qty: number }[] }[];
};

export type WithdrawalLine = { variantId: string; qty: number; price: string; name: string; variant: string };

export class WithdrawalError extends Error {
  constructor(
    readonly key: "withdrawalClosed" | "withdrawalNoItems" | "withdrawalBadItem",
    message: string,
  ) {
    super(message);
    this.name = "WithdrawalError";
  }
}

const cents = (amount: Money) => Math.round(Number(amount.toString()) * 100);
const euros = (amountInCents: number) => (amountInCents / 100).toFixed(2);

/**
 * The last moment to withdraw: the end of the 14th day after delivery. The
 * day is ended in UTC, which is an hour or two after midnight in the
 * Netherlands, so the customer never gets less than the law gives.
 */
export function withdrawalDeadline(deliveredAt: Date | string) {
  const deadline = new Date(deliveredAt);
  deadline.setUTCDate(deadline.getUTCDate() + WITHDRAWAL_DAYS);
  deadline.setUTCHours(23, 59, 59, 999);
  return deadline;
}

function takenByVariant(order: WithdrawableOrder) {
  const taken = new Map<string, number>();
  for (const withdrawal of order.withdrawals) {
    for (const item of withdrawal.items) taken.set(item.variantId, (taken.get(item.variantId) ?? 0) + item.qty);
  }
  return taken;
}

/** Lines that can still be withdrawn, with the quantity left. */
export function remainingLines(order: WithdrawableOrder): WithdrawalLine[] {
  const taken = takenByVariant(order);
  return order.orderItems
    .map((line) => ({
      variantId: line.variantId,
      qty: line.qty - (taken.get(line.variantId) ?? 0),
      price: euros(cents(line.price)),
      name: line.name,
      variant: line.variant,
    }))
    .filter((line) => line.qty > 0);
}

/** True while the customer can still withdraw from (part of) the order. */
export function canWithdraw(order: WithdrawableOrder, now = new Date()) {
  if (remainingLines(order).length === 0) return false;
  if (order.status === "PAID" || order.status === "SHIPPED") return true;
  if (order.status === "DELIVERED" && order.deliveredAt) return now <= withdrawalDeadline(order.deliveredAt);
  return false;
}

/**
 * Checks a selection against what is left and works out the refund.
 * `full` is true when the selection takes everything that was left.
 */
export function withdrawalAmounts(order: WithdrawableOrder, selection: { variantId: string; qty: number }[]) {
  const remaining = remainingLines(order);
  const taken = takenByVariant(order);
  const chosen = selection.filter((item) => item.qty > 0);
  if (chosen.length === 0) throw new WithdrawalError("withdrawalNoItems", "Choose at least one item to withdraw");

  let itemsCents = 0;
  const lines: WithdrawalLine[] = [];
  for (const item of chosen) {
    const line = remaining.find((r) => r.variantId === item.variantId);
    const repeated = lines.some((l) => l.variantId === item.variantId);
    if (!line || repeated || !Number.isInteger(item.qty) || item.qty > line.qty) {
      throw new WithdrawalError("withdrawalBadItem", "An item or quantity cannot be withdrawn");
    }
    // What was paid for the whole line, spread over its units. Counting
    // from the units withdrawn before keeps the rounding exact: all
    // withdrawals of a line together refund exactly what the line cost.
    const ordered = order.orderItems.find((o) => o.variantId === item.variantId)!;
    const paidCents = cents(ordered.price) * ordered.qty - cents(ordered.discount ?? 0);
    const before = taken.get(item.variantId) ?? 0;
    itemsCents +=
      Math.round((paidCents * (before + item.qty)) / ordered.qty) - Math.round((paidCents * before) / ordered.qty);
    lines.push({ ...line, qty: item.qty });
  }

  const full = remaining.every((line) => lines.find((l) => l.variantId === line.variantId)?.qty === line.qty);
  const shippingCents = full ? cents(order.shippingPrice) : 0;

  return {
    lines,
    full,
    itemsAmount: euros(itemsCents),
    shippingAmount: euros(shippingCents),
    total: euros(itemsCents + shippingCents),
  };
}

/**
 * What the withdraw form needs to show the same refund the server will
 * make: the order lines with their discounts, and what was withdrawn before.
 */
export function withdrawalBasis(order: WithdrawableOrder) {
  return {
    shippingPrice: euros(cents(order.shippingPrice)),
    orderItems: order.orderItems.map((line) => ({
      variantId: line.variantId,
      qty: line.qty,
      price: euros(cents(line.price)),
      discount: euros(cents(line.discount ?? 0)),
      name: line.name,
      variant: line.variant,
    })),
    withdrawn: order.withdrawals.flatMap((withdrawal) => withdrawal.items),
    lines: remainingLines(order),
  };
}
