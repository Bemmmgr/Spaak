"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/db/prisma";
import { getSessionUser, requireAdminUser } from "../auth-guard";
import { checkCoupon, normalizeCode } from "../coupons";
import { couponUses } from "../data/cart-summary";
import { shopperMessages } from "../i18n/action-messages";
import { ShopperError } from "../i18n/messages";
import { priceOrder } from "../pricing";
import { formatError } from "../utils";
import { couponSchema } from "../validators";
import { getMyCart } from "./cart.actions";

// Discount codes: customers add one to the cart; admins create and switch
// them off. The code is checked here for quick feedback and again when the
// order is placed, which is the check that counts.

export async function applyCoupon(input: { code: string }) {
  const m = await shopperMessages();
  try {
    const code = normalizeCode(String(input?.code ?? ""));
    const cart = await getMyCart();
    if (!cart || cart.items.length === 0) throw new ShopperError("cartEmpty", "Your cart is empty");

    const viewer = await getSessionUser();
    const coupon = code ? await prisma.coupon.findUnique({ where: { code } }) : null;
    checkCoupon(coupon, {
      eligibleCents: priceOrder(cart.items).eligibleCents,
      customerUses: coupon ? await couponUses(coupon.id, viewer?.id) : 0,
    });

    await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: code } });
    revalidatePath("/cart");
    return { success: true, message: m.t("couponApplied", { code }) };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

export async function removeCoupon() {
  const m = await shopperMessages();
  try {
    const cart = await getMyCart();
    if (cart) await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    revalidatePath("/cart");
    return { success: true, message: m.t("couponRemoved") };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

// Admin: create a discount code
export async function createCoupon(input: unknown) {
  try {
    await requireAdminUser();
    const data = couponSchema.parse(input);
    if (await prisma.coupon.findUnique({ where: { code: data.code } })) {
      throw new Error(`The code ${data.code} already exists`);
    }
    await prisma.coupon.create({ data: { ...data, value: data.type === "FREE_SHIPPING" ? 0 : data.value } });
    revalidatePath("/admin/coupons");
    return { success: true, message: `Coupon ${data.code} created` };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// Admin: switch a code on or off. Codes are not deleted: orders refer to them.
export async function setCouponActive(id: string, active: boolean) {
  try {
    await requireAdminUser();
    await prisma.coupon.update({ where: { id }, data: { active } });
    revalidatePath("/admin/coupons");
    return { success: true, message: active ? "Coupon activated" : "Coupon deactivated" };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}
