import { getTranslations } from "next-intl/server";
import { redirectLocalized } from "@/i18n/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getOrderForViewer } from "@/lib/data/orders";
import { getStripe } from "@/lib/payments/stripe";
import { settleStripeIntent } from "@/lib/payments/stripe-settle";

// Stripe sends the customer here after iDEAL | Wero, 3D Secure or a card
// payment. The intent is read from Stripe (the query string only names it),
// and a succeeded payment is settled here as well as by the webhook, so the
// order shows as paid even if the webhook is late or not set up locally.
const StripePaymentSuccessPage = async (props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ payment_intent?: string }>;
}) => {
  const { id } = await props.params;
  const { payment_intent: paymentIntentId } = await props.searchParams;

  const order = await getOrderForViewer(id);
  if (!order || !paymentIntentId) notFound();

  const intent = await getStripe().paymentIntents.retrieve(paymentIntentId);
  if (intent.metadata?.orderId !== order.id) notFound();

  const t = await getTranslations("Order");

  if (intent.status === "succeeded") {
    try {
      await settleStripeIntent(intent);
    } catch (error) {
      // The webhook reports a mismatch too; the customer sees the order page
      console.error(`Could not settle ${intent.id} on return:`, error);
    }
  } else if (intent.status !== "processing") {
    // Failed or abandoned: back to the order, where the customer can try again
    return redirectLocalized(`/order/${id}`);
  }

  return (
    <div className="mx-auto max-w-md space-y-4 py-10 text-center">
      <h1 className="text-2xl">{t("thanks")}</h1>
      <p className="text-muted-foreground">
        {intent.status === "succeeded" ? t("processingOrder") : t("paymentProcessing")}
      </p>

      <Button asChild>
        <Link href={`/order/${id}`}>{t("viewOrder")}</Link>
      </Button>
    </div>
  );
};

export default StripePaymentSuccessPage;
