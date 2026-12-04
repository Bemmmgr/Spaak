import { getTranslations } from "next-intl/server";
import { auth } from "@/auth";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShippingAddress } from "@/types";
import { getOrderForViewer } from "@/lib/data/orders";
import OrderDetailsTable from "./order-details-table";
import Stripe from "stripe";
import { CURRENCY } from "@/lib/constants";

// order page
export async function generateMetadata() {
  const t = await getTranslations("Order");
  return { title: t("orderTitle") };
}

const OrderDetailsPage = async (props: {
  params: Promise<{
    id: string;
  }>;
}) => {
  const { id } = await props.params;

  const order = await getOrderForViewer(id);
  if (!order) notFound();

  // update order buttons(COD)
  const session = await auth();

  // order form payment intent
  let client_secret: string | null = null;

  // check if not paid and using stripe
  if (order.paymentMethod === "Stripe" && !order.isPaid) {
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

    if (!stripeSecretKey) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }

    // init stripe instance
    const stripe = new Stripe(stripeSecretKey);

    // create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(Number(order.totalPrice) * 100),
      currency: CURRENCY,
      metadata: { orderId: order.id },
    });
    client_secret = paymentIntent.client_secret;
  }

  return (
    <OrderDetailsTable
      order={{
        ...order,
        shippingAddress: order.shippingAddress as ShippingAddress,
      }}
      stripeClientSecret={client_secret}
      paypalClientId={process.env.PAYPAL_CLIENT_ID || "sb"}
      isAdmin={session?.user?.role === "admin" || false}
    />
  );
};

export default OrderDetailsPage;
