import { getTranslations } from "next-intl/server";
import Stripe from "stripe";
import { redirectLocalized } from "@/i18n/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getOrderForViewer } from "@/lib/data/orders";

const StripePaymentSuccessPage = async (props: {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{ payment_intent: string }>;
}) => {
  const { id } = await props.params;
  const { payment_intent: paymentIntentId } = await props.searchParams;

  // fetch order
  const order = await getOrderForViewer(id);
  if (!order) notFound();

  // retrieve payment intent
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

  // check if intent is valid
  if (
    paymentIntent.metadata.orderId === null ||
    paymentIntent.metadata.orderId !== order.id.toString()
  ) {
    return notFound();
  }

  // check if payment is successful
  const isSuccess = paymentIntent.status === "succeeded";
  if (!isSuccess) return redirectLocalized(`/order/${id}`);
  const t = await getTranslations("Order");

  return (
    <div className="mx-auto max-w-md space-y-4 py-10 text-center">
      <h1 className="text-2xl">{t("thanks")}</h1>
      <p className="text-muted-foreground">{t("processingOrder")}</p>

      <Button asChild>
        <Link href={`/order/${id}`}>{t("viewOrder")}</Link>
      </Button>
    </div>
  );
};

export default StripePaymentSuccessPage;
