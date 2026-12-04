// Order statuses and the changes allowed between them. Pure, so the UI and
// the tests can use it; the database side is in ./lifecycle.ts.
//
//   PENDING_PAYMENT ──paid──▶ PAID ──shipped──▶ SHIPPED ──delivered──▶ DELIVERED
//          │
//          └──expired / cancelled──▶ CANCELLED ──late payment, stock retaken──▶ PAID
//
// Cancelling a paid order needs a refund and arrives with the withdrawal flow.

export const ORDER_STATUSES = ["PENDING_PAYMENT", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Who made a change: shown in the order history. */
export type OrderActor = "customer" | "admin" | "payment" | "system";

export type CancelReason = "EXPIRED" | "CUSTOMER" | "ADMIN";

export const ORDER_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  PENDING_PAYMENT: ["PAID", "CANCELLED"],
  PAID: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  // Only for a payment that arrives after the order was cancelled
  CANCELLED: ["PAID"],
};

export function canTransition(from: OrderStatus, to: OrderStatus) {
  return ORDER_TRANSITIONS[from].includes(to);
}

export class OrderTransitionError extends Error {
  constructor(from: OrderStatus, to: OrderStatus) {
    super(`An order cannot go from ${from} to ${to}`);
    this.name = "OrderTransitionError";
  }
}

/** Statuses whose orders have been paid for and count as sales. */
export const PAID_STATUSES: readonly OrderStatus[] = ["PAID", "SHIPPED", "DELIVERED"];

export function isPaidStatus(status: OrderStatus) {
  return PAID_STATUSES.includes(status);
}

/** True while the customer can still pay: unpaid and inside the payment window. */
export function isPaymentDue(order: { status: OrderStatus; expiresAt: Date | string | null }, now = new Date()) {
  if (order.status !== "PENDING_PAYMENT") return false;
  return order.expiresAt === null || new Date(order.expiresAt) > now;
}

/** When an order placed now stops holding its stock. */
export function paymentDeadline(windowMinutes: number, now = new Date()) {
  return new Date(now.getTime() + windowMinutes * 60_000);
}
