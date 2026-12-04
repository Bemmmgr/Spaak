import { getTranslations } from "next-intl/server";
import { Metadata } from "next";
import { getMyCheckoutDetails } from "@/lib/data/users";
import PaymentMethodForm from "./payment-method-form";
import CheckoutSteps from "@/components/shared/checkout-steps";

export async function generateMetadata() {
  const t = await getTranslations("Checkout");
  return { title: t("paymentTitle") };
}

// payment method page
const PaymentMethodPage = async () => {
  const user = await getMyCheckoutDetails();

  return (
    <>
      <CheckoutSteps current={2} />
      <PaymentMethodForm preferredPaymentMethod={user.paymentMethod} />
    </>
  );
};

export default PaymentMethodPage;
