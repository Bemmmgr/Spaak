import "server-only";
import { prisma } from "@/db/prisma";
import { checkCoupon, CouponError, type CouponErrorKey } from "@/lib/coupons";
import { priceOrder } from "@/lib/pricing";
import type { CartItem } from "@/types";

/** How often a customer already used a coupon (0 for a visitor). */
export async function couponUses(couponId: string, userId?: string) {
  return userId ? prisma.couponRedemption.count({ where: { couponId, userId } }) : 0;
}

export type CartSummary = ReturnType<typeof priceOrder> & {
  couponCode: string | null;
  couponApplied: boolean;
  couponProblem: { key: CouponErrorKey; values?: Record<string, string | number> } | null;
};

/**
 * The cart's totals with its discount code, if the code still applies. A code
 * can stop applying after it was added (the cart changed, the code expired);
 * then the totals leave it out and `couponProblem` says why.
 */
export async function cartSummary(cart: { items: CartItem[]; couponCode: string | null }, userId?: string): Promise<CartSummary> {
  let coupon = null;
  let couponProblem: CartSummary["couponProblem"] = null;

  if (cart.couponCode) {
    const found = await prisma.coupon.findUnique({ where: { code: cart.couponCode } });
    try {
      checkCoupon(found, {
        eligibleCents: priceOrder(cart.items).eligibleCents,
        customerUses: found ? await couponUses(found.id, userId) : 0,
      });
      coupon = found;
    } catch (error) {
      if (!(error instanceof CouponError)) throw error;
      couponProblem = { key: error.key, values: error.values };
    }
  }

  return {
    ...priceOrder(cart.items, coupon),
    couponCode: cart.couponCode,
    couponApplied: Boolean(coupon),
    couponProblem,
  };
}
