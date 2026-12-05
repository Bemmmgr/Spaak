import { getTranslations } from "next-intl/server";
import { auth } from "@/auth";
import { notFound } from "next/navigation";
import { ShippingAddress } from "@/types";
import { getOrderForViewer } from "@/lib/data/orders";
import OrderDetailsTable from "./order-details-table";
import { isPaymentDue } from "@/lib/orders/status";
import { getStripe } from "@/lib/payments/stripe";

// order page
export async function generateMetadata() {
  const t = await getTranslations("Order");
  return { title: t("orderTitle") };
}

/** True when the customer has confirmed a Stripe payment that is not settled yet. */
async function stripePaymentProcessing(intentId: string | null) {
  if (!intentId) return false;
  try {
    return (await getStripe().paymentIntents.retrieve(intentId)).status === "processing";
  } catch (error) {
    // The page still works without the hint
    console.error(`Could not read PaymentIntent ${intentId}:`, error);
    return false;
  }
}

const OrderDetailsPage = async (props: {
  params: Promise<{
    id: string;
  }>;
}) => {
  const { id } = await props.params;

  const order = await getOrderForViewer(id);
  if (!order) notFound();

  const session = await auth();

  // No PaymentIntent is made here: the payment form asks for one when the
  // customer pays, and the order keeps it for later attempts
  const paymentProcessing =
    order.paymentMethod === "Stripe" && isPaymentDue(order) && (await stripePaymentProcessing(order.stripePaymentIntentId));

  return (
    <OrderDetailsTable
      order={{
        ...order,
        shippingAddress: order.shippingAddress as ShippingAddress,
        withdrawals: order.withdrawals.map((withdrawal) => ({
          ...withdrawal,
          itemsAmount: withdrawal.itemsAmount.toString(),
          shippingAmount: withdrawal.shippingAmount.toString(),
        })),
        refunds: order.refunds.map((refund) => ({ ...refund, amount: refund.amount.toString() })),
      }}
      paymentProcessing={paymentProcessing}
      paypalClientId={process.env.PAYPAL_CLIENT_ID || "sb"}
      isAdmin={session?.user?.role === "admin" || false}
    />
  );
};

export default OrderDetailsPage;
