"use server";

import { getLocale } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/db/prisma";
import { getSessionUser, requireAdminUser } from "../auth-guard";
import { shopperMessages } from "../i18n/action-messages";
import { ShopperError } from "../i18n/messages";
import { canWithdraw, remainingLines } from "../orders/withdrawal";
import { declareWithdrawal, receiveWithdrawal, refundWithdrawal } from "../orders/withdrawals";
import { issueRefund } from "../payments/refunds";
import { formatError, type SiteLocale } from "../utils";
import { withdrawalSchema } from "../validators";

// The withdrawal function (herroepingsknop). It works without signing in:
// the law does not allow requiring an account, so a visitor identifies the
// order by its number and the email address it was placed with. A
// signed-in customer's own orders need only the order number.

const notFound = () =>
  new ShopperError("withdrawalNotFound", "No order that can be withdrawn matches this order number and email address");

/** The order a visitor wants to withdraw from, found by order number and email. */
export async function findWithdrawableOrder(input: { orderNumber: string; email: string }) {
  const m = await shopperMessages();
  try {
    const { orderNumber, email } = withdrawalSchema.pick({ orderNumber: true, email: true }).parse(input);
    const viewer = await getSessionUser();

    const order = await prisma.order.findFirst({
      where: { orderNumber },
      include: {
        orderItems: true,
        withdrawals: { select: { items: { select: { variantId: true, qty: true } } } },
        user: { select: { name: true, email: true } },
      },
    });
    // The same answer for "no such order" and "wrong email", so order numbers reveal nothing
    const allowed = order && (order.userId === viewer?.id || order.user.email.toLowerCase() === email.toLowerCase());
    if (!order || !allowed || !canWithdraw(order)) throw notFound();

    return {
      success: true,
      message: "",
      order: {
        orderNumber: order.orderNumber,
        name: order.user.name,
        email,
        shippingPrice: order.shippingPrice.toString(),
        lines: remainingLines(order),
      },
    };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

/** Submits the withdrawal declaration after the customer confirmed it. */
export async function submitWithdrawal(input: {
  orderNumber: string;
  email: string;
  name: string;
  reason?: string;
  items: { variantId: string; qty: number }[];
}) {
  const m = await shopperMessages();
  try {
    const data = withdrawalSchema.parse(input);
    const viewer = await getSessionUser();

    const order = await prisma.order.findFirst({
      where: { orderNumber: data.orderNumber },
      select: { id: true, userId: true, user: { select: { email: true } } },
    });
    const owns = Boolean(order && viewer && order.userId === viewer.id);
    if (!order || (!owns && order.user.email.toLowerCase() !== data.email.toLowerCase())) throw notFound();

    const result = await declareWithdrawal({
      orderId: order.id,
      items: data.items,
      name: data.name,
      email: data.email,
      reason: data.reason,
      locale: (await getLocale()) as SiteLocale,
    });

    revalidatePath(`/order/${order.id}`);
    return { success: true, message: m.t("withdrawalDeclared", { number: result.number }), result };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

// Admin: the returned goods arrived; restock and refund
export async function markWithdrawalReceived(withdrawalId: string) {
  try {
    await requireAdminUser();
    const refunded = await receiveWithdrawal(withdrawalId);
    revalidatePath("/admin/withdrawals");
    return {
      success: true,
      message: refunded ? "Return received and refunded" : "Return received; the refund failed and can be retried",
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// Admin: try a refund again after the provider refused it
export async function retryWithdrawalRefund(withdrawalId: string) {
  try {
    await requireAdminUser();
    if (!(await refundWithdrawal(withdrawalId))) throw new Error("The refund failed again. Check the payment provider.");
    revalidatePath("/admin/withdrawals");
    return { success: true, message: "Refund issued" };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// Admin: refund a payment that arrived after the order was cancelled
export async function refundLatePayment(orderId: string) {
  try {
    await requireAdminUser();
    const order = await prisma.order.findFirst({
      where: { id: orderId },
      select: { status: true, paidAt: true, totalPrice: true },
    });
    if (!order || order.status !== "CANCELLED" || !order.paidAt) {
      throw new Error("Only a cancelled order that was paid can be refunded this way");
    }

    const refund = await issueRefund({ orderId, amount: order.totalPrice.toString(), reason: "PAID_AFTER_CANCEL" });
    await prisma.orderEvent.create({
      data: { orderId, fromStatus: "CANCELLED", toStatus: "CANCELLED", actor: "admin", note: `Late payment refunded (${refund.status.toLowerCase()})` },
    });
    revalidatePath(`/order/${orderId}`);
    return { success: true, message: "Refund issued" };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}
