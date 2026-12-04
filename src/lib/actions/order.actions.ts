"use server";

import { shopperMessages } from "@/lib/i18n/action-messages";
import { ShopperError } from "@/lib/i18n/messages";

import { formatError } from "../utils";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { getMyCart } from "./cart.actions";
import { insertOrderSchema } from "../validators";
import { prisma } from "@/db/prisma";
import { PaymentResult } from "@/types";
import { calcPrice, priceCartItems } from "../pricing";
import { paypal } from "../paypal";
import { revalidatePath } from "next/cache";
import { requireAdminUser, requireUser } from "../auth-guard";
import { updateOrderToPaid } from "../payments/mark-order-paid";

/** The order, if it belongs to the signed-in user and is still unpaid. */
async function getOwnUnpaidOrder(orderId: string) {
  const { id: userId } = await requireUser();
  const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
  if (!order) throw new ShopperError("orderNotFound", "Order not found");
  if (order.isPaid) throw new ShopperError("orderAlreadyPaid", "Order is already paid");
  return order;
}

// create order action
// create order & create order items
export async function createOrder() {
  const m = await shopperMessages();
  try {
    const { id: userId } = await requireUser();

    const cart = await getMyCart();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, address: true, paymentMethod: true },
    });
    if (!user) throw new ShopperError("signInRequired", "User not found");

    if (!cart || cart.items.length === 0) {
      return {
        success: false,
        message: m.t("cartEmpty"),
        redirectTo: "/cart",
      };
    }

    if (!user.address) {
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

    // Price the order from the catalogue, not from the stored cart amounts
    const variants = await prisma.productVariant.findMany({
      where: { id: { in: cart.items.map((item) => item.variantId) } },
      include: { product: { select: { name: true, slug: true, images: true, price: true } } },
    });
    const items = priceCartItems(cart.items, variants);

    // create order object
    const order = insertOrderSchema.parse({
      userId: user.id,
      shippingAddress: user.address,
      paymentMethod: user.paymentMethod,
      ...calcPrice(items),
    });

    // create a transaction to create order and order items in prisma
    const insertedOrderId = await prisma.$transaction(async (tx) => {
      // create order
      const insertedOrder = await tx.order.create({ data: order });

      //   create orderItems from cart items
      for (const item of items) {
        await tx.orderItem.create({
          data: {
            orderId: insertedOrder.id,
            productId: item.productId,
            variantId: item.variantId,
            variant: item.variant,
            sku: variants.find((v) => v.id === item.variantId)?.sku ?? "",
            qty: item.quantity,
            price: item.price,
            name: item.name,
            slug: item.slug,
            image: item.image,
          },
        });
      }

      //  create order - then clear cart
      await tx.cart.update({
        where: { id: cart.id },
        data: {
          items: [],
          totalPrice: 0,
          taxPrice: 0,
          shippingPrice: 0,
          itemsPrice: 0,
        },
      });

      return insertedOrder.id;
    });

    if (!insertedOrderId) throw new ShopperError("orderFailed", "Order not created");

    return {
      success: true,
      message: m.t("orderCreated"),
      redirectTo: `/order/${insertedOrderId}`,
    };
  } catch (error) {
    if (isRedirectError(error)) throw error;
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

// Delete an order
export async function deleteOrder(id: string) {
  try {
    await requireAdminUser();
    await prisma.order.delete({
      where: { id },
    });

    revalidatePath("/admin/orders");

    return {
      success: true,
      message: "Order deleted successfully",
    };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

// update the order to paid by COD(cash on deilvery)
export async function updateOrderToPaidCOD(orderId: string) {
  try {
    await requireAdminUser();

    const order = await prisma.order.findFirst({ where: { id: orderId } });
    if (!order) throw new Error("Order not found");
    if (order.paymentMethod !== "CashOnDelivery") {
      throw new Error("Only cash-on-delivery orders can be marked as paid here");
    }

    await updateOrderToPaid({ orderId });

    revalidatePath(`/order/${orderId}`);
    return {
      success: true,
      message: "Order marked as paid",
    };
  } catch (error) {
    return {
      success: false,
      message: formatError(error),
    };
  }
}

// update COD order to delivered
export async function deliverOrder(orderId: string) {
  try {
    await requireAdminUser();

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
      },
    });

    if (!order) throw new Error("Order not found");
    if (!order.isPaid) throw new Error("Order is not paid");

    await prisma.order.update({
      where: { id: orderId },
      data: {
        isDelivered: true,
        deliveredAt: new Date(),
      },
    });

    revalidatePath(`/order/${orderId}`);

    return { success: true, message: "Order has been marked as delivered" };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}
