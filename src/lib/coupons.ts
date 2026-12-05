// Discount code rules. Pure, so the cart, checkout and tests share them.
//
// - A code works between its start and end, while active, until its total
//   uses run out, and (usually) once per customer.
// - Only items not on sale count: towards the minimum spend and for the
//   discount itself.

export const COUPON_TYPES = ["PERCENT", "FIXED", "FREE_SHIPPING"] as const;
export type CouponType = (typeof COUPON_TYPES)[number];

type Money = string | number | { toString(): string };

export type CouponRule = {
  code: string;
  type: CouponType;
  value: Money;
  minSpend: Money;
  startsAt: Date | string | null;
  endsAt: Date | string | null;
  maxUses: number | null;
  usedCount: number;
  oncePerCustomer: boolean;
  active: boolean;
};

export type CouponErrorKey =
  | "couponNotFound"
  | "couponExpired"
  | "couponNotStarted"
  | "couponUsedUp"
  | "couponAlreadyUsed"
  | "couponMinSpend"
  | "couponNoEligibleItems";

export class CouponError extends Error {
  constructor(
    readonly key: CouponErrorKey,
    message: string,
    readonly values?: Record<string, string | number>,
  ) {
    super(message);
    this.name = "CouponError";
  }
}

/** Codes are compared in capitals and without spaces. */
export function normalizeCode(code: string) {
  return code.replace(/\s+/g, "").toUpperCase();
}

const cents = (amount: Money) => Math.round(Number(amount.toString()) * 100);

/**
 * Throws a CouponError when the coupon cannot be used now.
 * `eligibleCents` is the value of the items it may discount;
 * `customerUses` how often this customer already used it.
 */
export function checkCoupon(
  coupon: CouponRule | null,
  { eligibleCents, customerUses, now = new Date() }: { eligibleCents: number; customerUses: number; now?: Date },
) {
  // An inactive code looks the same as an unknown one
  if (!coupon || !coupon.active) throw new CouponError("couponNotFound", "This discount code does not exist");
  if (coupon.startsAt && new Date(coupon.startsAt) > now) {
    throw new CouponError("couponNotStarted", "This discount code is not valid yet");
  }
  if (coupon.endsAt && new Date(coupon.endsAt) < now) throw new CouponError("couponExpired", "This discount code has expired");
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    throw new CouponError("couponUsedUp", "This discount code has been used up");
  }
  if (coupon.oncePerCustomer && customerUses > 0) {
    throw new CouponError("couponAlreadyUsed", "You have already used this discount code");
  }
  if (eligibleCents === 0) {
    throw new CouponError("couponNoEligibleItems", "This discount code does not apply to items on sale");
  }
  if (eligibleCents < cents(coupon.minSpend)) {
    const amount = Number(coupon.minSpend.toString()).toFixed(2);
    throw new CouponError("couponMinSpend", `This discount code needs at least €${amount} of items not on sale`, { amount });
  }
}
