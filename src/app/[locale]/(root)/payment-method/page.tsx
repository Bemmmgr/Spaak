import { Metadata } from "next";
import { getMyCheckoutDetails } from "@/lib/data/users";
import PaymentMethodForm from "./payment-method-form";
import CheckoutSteps from "@/components/shared/checkout-steps";

export const metadata: Metadata = {
  title: "Select Payment Method",
};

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
