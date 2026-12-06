"use server";

import { shopperMessages } from "@/lib/i18n/action-messages";
import { ShopperError } from "@/lib/i18n/messages";

import { formatError } from "../utils";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { getMyCart } from "./cart.actions";
import { checkoutKeySchema, insertOrderSchema, shipOrderSchema } from "../validators";
import { prisma } from "@/db/prisma";
import { CartItem, PaymentResult } from "@/types";
import { priceCartItems, priceOrder } from "../pricing";
import { checkCoupon, CouponError } from "../coupons";
import { paypal } from "../paypal";
import { revalidatePath } from "next/cache";
import { requireAdminUser, requireUser } from "../auth-guard";
import { isOrderNumberClash, isUniqueClash, newOrderNumber } from "../order-number";
import { updateOrderToPaid } from "../payments/mark-order-paid";
import { isPayable, paymentIntentForOrder, toCents } from "../payments/stripe";
import { PAYMENT_WINDOW_MINUTES } from "../constants";
import { paymentDeadline, type OrderStatus } from "../orders/status";
import {
  cancelUnpaidOrder,
  expireUnpaidOrders,
  reserveStock,
  StockShortError,
  transitionOrder,
} from "../orders/lifecycle";

/** The order, if it belongs to the signed-in user and can still be paid. */
async function getOwnUnpaidOrder(orderId: string) {
  const { id: userId } = await requireUser();
  const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
  if (!order) throw new ShopperError("orderNotFound", "Order not found");
  if (order.status === "CANCELLED") throw new ShopperError("orderIsCancelled", "This order has been cancelled");
  if (order.status !== "PENDING_PAYMENT") throw new ShopperError("orderAlreadyPaid", "Order is already paid");
  if (order.expiresAt && order.expiresAt <= new Date()) {
    const result = await cancelUnpaidOrder(order.id, { actor: "system", reason: "EXPIRED", onlyIfExpired: true });
    if (result === "payment-in-progress") throw paymentInProgress();
    throw new ShopperError("orderExpired", "The payment time for this order has run out");
  }
  return order;
}

const paymentInProgress = () =>
  new ShopperError("paymentInProgress", "A payment for this order is already being processed");

// Start (or resume) a Stripe payment for an unpaid order. The Payment Element
// collects the details first and then confirms with the secret returned here.
export async function startStripePayment(orderId: string) {
  const m = await shopperMessages();
  try {
    const order = await getOwnUnpaidOrder(orderId);
    if (order.paymentMethod !== "Stripe") throw new ShopperError("orderCannotBePaid", "This order cannot be paid this way");

    const intent = await paymentIntentForOrder(order);
    if (intent.status === "processing" || intent.status === "succeeded") throw paymentInProgress();
    if (!isPayable(intent) || !intent.client_secret || intent.amount !== toCents(order.totalPrice)) {
      throw new ShopperError("orderCannotBePaid", "This order can no longer be paid online");
    }

    return { success: true, message: "", clientSecret: intent.client_secret };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

// Place an order from the cart.
//
// The cart row is locked for the whole transaction, so two checkouts of the
// same cart run one after the other: the second finds the order the first
// made (same checkout key) or an empty cart. Inside the lock the cart is
// priced from the catalogue, its stock is taken, the order is written and the
// cart is emptied, all or nothing.
type CheckoutResult = { success: boolean; message: string; redirectTo?: string };

export async function createOrder(input: { checkoutKey: string }): Promise<CheckoutResult> {
  const m = await shopperMessages();
  try {
    const { id: userId } = await requireUser();
    const checkoutKey = checkoutKeySchema.parse(input?.checkoutKey);

    const orderFor = (order: { id: string }) => ({
      success: true,
      message: m.t("orderCreated"),
      redirectTo: `/order/${order.id}`,
    });

    // A repeated submit of the same checkout gets the order it already made
    const existing = await prisma.order.findFirst({ where: { checkoutKey, userId }, select: { id: true } });
    if (existing) return orderFor(existing);

    const cart = await getMyCart();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        paymentMethod: true,
        // The default address; the order keeps a copy
        addresses: { where: { isDefault: true }, take: 1, select: { fullName: true, streetAddress: true, city: true, postalCode: true, country: true } },
      },
    });
    if (!user) throw new ShopperError("signInRequired", "User not found");
    const address = user.addresses[0];

    if (!cart || cart.items.length === 0) {
      return {
        success: false,
        message: m.t("cartEmpty"),
        redirectTo: "/cart",
      };
    }

    if (!address) {
      return {
        success: false,
        message: m.t("noShippingAddress"),
        redirectTo: "/shipping-address",
      };
    }

    if (!user.paymentMethod) {
      return {
        success: false,
        message: m.t("noPaymentMethod"),
        redirectTo: "/payment-method",
      };
    }

    // Give back stock held by unpaid orders that ran out of time first
    await expireUnpaidOrders();

    const placeOrder = (orderNumber: string) =>
      prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT 1 FROM "Cart" WHERE "id" = ${cart.id} FOR UPDATE`;

        // Another request with this key may have finished while we waited
        const placed = await tx.order.findFirst({ where: { checkoutKey, userId }, select: { id: true } });
        if (placed) return placed.id;

        const locked = await tx.cart.findUnique({ where: { id: cart.id }, select: { items: true, couponCode: true } });
        const cartItems = (locked?.items ?? []) as CartItem[];
        if (cartItems.length === 0) throw new ShopperError("cartEmpty", "Your cart is empty");

        // Price the order from the catalogue, not from the stored cart amounts
        const variants = await tx.productVariant.findMany({
          where: { id: { in: cartItems.map((item) => item.variantId) } },
          include: {
            product: { select: { name: true, slug: true, images: true, price: true, vatRate: true, archivedAt: true } },
            // Reduced items get no coupon discount
            priceHistory: { select: { price: true, effectiveFrom: true } },
          },
        });
        const items = priceCartItems(cartItems, variants);

        // The discount code is checked again under a lock on the code, so its
        // use limits hold when two customers check out at once
        let coupon = null;
        if (locked?.couponCode) {
          await tx.$executeRaw`SELECT 1 FROM "Coupon" WHERE "code" = ${locked.couponCode} FOR UPDATE`;
          coupon = await tx.coupon.findUnique({ where: { code: locked.couponCode } });
          checkCoupon(coupon, {
            eligibleCents: priceOrder(items).eligibleCents,
            customerUses: coupon ? await tx.couponRedemption.count({ where: { couponId: coupon.id, userId } }) : 0,
          });
        }
        const { lineDiscounts, eligibleCents: _eligible, ...totals } = priceOrder(items, coupon);

        try {
          await reserveStock(tx, items.map((item) => ({ variantId: item.variantId, qty: item.quantity })));
        } catch (error) {
          if (!(error instanceof StockShortError)) throw error;
          const name = items.find((item) => item.variantId === error.variantId)?.name ?? "";
          throw new ShopperError("stockChanged", `${name} has just sold out or run low. Please check your cart.`, { name });
        }

        const order = insertOrderSchema.parse({
          orderNumber,
          userId: user.id,
          shippingAddress: address,
          paymentMethod: user.paymentMethod,
          ...totals,
          couponCode: coupon?.code ?? null,
        });
        const insertedOrder = await tx.order.create({
          data: { ...order, checkoutKey, expiresAt: paymentDeadline(PAYMENT_WINDOW_MINUTES) },
        });

        for (const [index, item] of items.entries()) {
          await tx.orderItem.create({
            data: {
              orderId: insertedOrder.id,
              productId: item.productId,
              variantId: item.variantId,
              variant: item.variant,
              sku: variants.find((v) => v.id === item.variantId)?.sku ?? "",
              qty: item.quantity,
              price: item.price,
              discount: lineDiscounts[index],
              vatRate: item.vatRate,
              name: item.name,
              slug: item.slug,
              image: item.image,
            },
          });
        }

        await tx.orderEvent.create({
          data: { orderId: insertedOrder.id, fromStatus: null, toStatus: "PENDING_PAYMENT", actor: "customer" },
        });

        if (coupon) {
          await tx.couponRedemption.create({ data: { couponId: coupon.id, orderId: insertedOrder.id, userId } });
          await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
        }

        await tx.cart.update({
          where: { id: cart.id },
          data: {
            items: [],
            totalPrice: 0,
            taxPrice: 0,
            shippingPrice: 0,
            itemsPrice: 0,
            couponCode: null,
          },
        });

        return insertedOrder.id;
      });

    // A clash on the random order number (very unlikely) retries with a new
    // one; a clash on the checkout key means the same checkout already won.
    let insertedOrderId: string | undefined;
    for (let attempt = 0; attempt < 3 && !insertedOrderId; attempt++) {
      try {
        insertedOrderId = await placeOrder(newOrderNumber());
      } catch (error) {
        if (isUniqueClash(error, "checkoutKey")) {
          const winner = await prisma.order.findFirst({ where: { checkoutKey, userId }, select: { id: true } });
          if (winner) return orderFor(winner);
        }
        if (!isOrderNumberClash(error) || attempt === 2) throw error;
      }
    }

    if (!insertedOrderId) throw new ShopperError("orderFailed", "Order not created");

    return orderFor({ id: insertedOrderId });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    // A code that stopped applying: back to the cart, where it can be removed
    if (error instanceof CouponError) return { success: false, message: m.error(error), redirectTo: "/cart" };
    return { success: false, message: m.error(error) };
  }
}

// The customer, or an admin, cancels an order that has not been paid. Its
// stock goes back on sale.
export async function cancelOrder(orderId: string) {
  const m = await shopperMessages();
  try {
    const viewer = await requireUser();
    const isAdmin = viewer.role === "admin";

    const order = await prisma.order.findFirst({
      where: isAdmin ? { id: orderId } : { id: orderId, userId: viewer.id },
      select: { id: true },
    });
    if (!order) throw new ShopperError("orderNotFound", "Order not found");

    const result = await cancelUnpaidOrder(order.id, {
      actor: isAdmin ? "admin" : "customer",
      reason: isAdmin ? "ADMIN" : "CUSTOMER",
    });
    if (result === "payment-in-progress") throw paymentInProgress();
    if (result !== "cancelled") throw new ShopperError("orderCannotBeCancelled", "This order can no longer be cancelled");

    revalidatePath(`/order/${orderId}`);
    return { success: true, message: m.t("orderCancelled") };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

// create new paypal order
export async function createPayPalOrder(orderId: string) {
  const m = await shopperMessages();
  try {
    const order = await getOwnUnpaidOrder(orderId);

    // create paypal order
    const paypalOrder = await paypal.createOrder(Number(order.totalPrice));

    // update order with paypal order id
    await prisma.order.update({
      where: { id: orderId },
      data: {
        paymentResult: {
          id: paypalOrder.id,
          status: "CREATED",
          email_address: "",
          pricePaid: "0",
        },
      },
    });

    return {
      success: true,
      message: m.t("paypalCreated"),
      data: paypalOrder.id,
    };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

// approve & update order to paid
export async function approvePayPalOrder(
  orderId: string,
  data: { orderID: string },
) {
  const m = await shopperMessages();
  try {
    const order = await getOwnUnpaidOrder(orderId);

    const captureData = await paypal.capturePayment(data.orderID);

    if (
      !captureData ||
      captureData.id !== (order.paymentResult as PaymentResult)?.id ||
      captureData.status !== "COMPLETED"
    ) {
      throw new ShopperError("paypalFailed", "Error in paypal payment");
    }

    // What PayPal actually captured, checked against the order total
    const captured = captureData.purchase_units?.[0]?.payments?.captures?.[0]?.amount;
    if (!captured) throw new ShopperError("paypalFailed", "PayPal did not report a captured amount");

    await updateOrderToPaid({
      orderId,
      paymentResult: {
        id: captureData.id,
        status: captureData.status,
        email_address: captureData.payer?.email_address ?? "",
        pricePaid: captured.value,
        captureId: captureData.purchase_units?.[0]?.payments?.captures?.[0]?.id,
      },
      payment: { amount: captured.value, currency: captured.currency_code },
    });

    revalidatePath(`/order/${orderId}`);

    return {
      success: true,
      message: m.t("orderPaid"),
    };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

// Delete an order. Only a cancelled order that was never paid can go; any
// order with money attached stays for the bookkeeping record.
export async function deleteOrder(id: string) {
  try {
    await requireAdminUser();
    const { count } = await prisma.order.deleteMany({
      where: { id, status: "CANCELLED", paidAt: null },
    });
    if (count === 0) throw new Error("Only cancelled, unpaid orders can be deleted");

    revalidatePath("/admin/orders");

    return {
      success: true,
      message: "Order deleted successfully",
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

/** An admin status change: checks the current status first for a clear message. */
async function adminTransition(
  orderId: string,
  from: OrderStatus,
  to: OrderStatus,
  wrongStatusMessage: string,
  data: Parameters<typeof transitionOrder>[1]["data"] = {},
) {
  await requireAdminUser();

  const order = await prisma.order.findFirst({ where: { id: orderId }, select: { status: true } });
  if (!order) throw new Error("Order not found");
  if (order.status !== from) throw new Error(wrongStatusMessage);

  const changed = await prisma.$transaction((tx) =>
    transitionOrder(tx, { orderId, from, to, actor: "admin", data }),
  );
  if (!changed) throw new Error("The order was changed by someone else. Reload and try again.");

  revalidatePath(`/order/${orderId}`);
}

// Hand a paid order to the carrier
export async function shipOrder(orderId: string, input: { carrier: string; trackingNumber: string }) {
  try {
    const { carrier, trackingNumber } = shipOrderSchema.parse(input);
    await adminTransition(orderId, "PAID", "SHIPPED", "Only a paid order can be shipped", {
      carrier,
      trackingNumber,
      shippedAt: new Date(),
    });
    return { success: true, message: "Order has been marked as shipped" };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// Record that the carrier delivered a shipped order
export async function deliverOrder(orderId: string) {
  try {
    await adminTransition(orderId, "SHIPPED", "DELIVERED", "Only a shipped order can be marked delivered", {
      deliveredAt: new Date(),
    });
    return { success: true, message: "Order has been marked as delivered" };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}
