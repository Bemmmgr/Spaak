"use client";

import { useState, type FormEvent } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { formatCurrency, type SiteLocale } from "@/lib/utils";
import { CURRENCY, SERVER_URL } from "@/lib/constants";
import { startStripePayment } from "@/lib/actions/order.actions";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY as string);

type Props = { amountInCents: number; orderId: string };

// The Payment Element shows the methods enabled in the Stripe Dashboard
// (iDEAL | Wero first for Dutch customers, cards with 3D Secure). The
// PaymentIntent is only asked for once the customer presses pay.
const StripeForm = ({ amountInCents, orderId }: Props) => {
  const stripe = useStripe();
  const elements = useElements();
  const locale = useLocale() as SiteLocale;
  const t = useTranslations("Order");

  const [isLoading, setIsLoading] = useState(false);
  const [errMessage, setErrMessage] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;

    setIsLoading(true);
    setErrMessage("");
    try {
      // Validate the details the customer entered before touching the order
      const { error: submitError } = await elements.submit();
      if (submitError) {
        setErrMessage(submitError.message ?? t("paymentError"));
        return;
      }

      const started = await startStripePayment(orderId);
      if (!started.success || !started.clientSecret) {
        setErrMessage(started.message || t("paymentError"));
        return;
      }

      // Redirects to the bank or 3D Secure when needed, then to return_url
      const { error } = await stripe.confirmPayment({
        elements,
        clientSecret: started.clientSecret,
        confirmParams: {
          return_url: `${SERVER_URL}/${locale}/order/${orderId}/stripe-payment-success`,
        },
      });
      if (error) {
        setErrMessage(
          error.type === "card_error" || error.type === "validation_error"
            ? (error.message ?? t("paymentError"))
            : t("paymentError"),
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="text-xl">{t("payOnline")}</div>
      {errMessage && <div className="text-destructive">{errMessage}</div>}

      <PaymentElement />
      <Button className="w-full" size="lg" disabled={!stripe || !elements || isLoading}>
        {isLoading ? t("paying") : t("payAmount", { amount: formatCurrency(amountInCents / 100, locale) })}
      </Button>
    </form>
  );
};

const StripePayment = ({ amountInCents, orderId }: Props) => {
  const locale = useLocale() as SiteLocale;

  return (
    <Elements
      stripe={stripePromise}
      options={{
        // Deferred intent: amount and currency must match the PaymentIntent
        mode: "payment",
        amount: amountInCents,
        currency: CURRENCY.toLowerCase(),
        locale,
        // Stripe renders in its own frame, so the shop's tokens are repeated here as plain values
        appearance: {
          theme: "stripe",
          variables: {
            colorPrimary: "#1a1a1a",
            colorText: "#1a1a1a",
            colorTextSecondary: "#5e5d58",
            colorBackground: "#ffffff",
            colorDanger: "#b3261e",
            borderRadius: "8px",
            fontFamily: "Inter, system-ui, sans-serif",
          },
        },
      }}
    >
      <StripeForm amountInCents={amountInCents} orderId={orderId} />
    </Elements>
  );
};

export default StripePayment;
