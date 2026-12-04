import { getTranslations } from "next-intl/server";
import { Metadata } from "next";
import { redirectLocalized } from "@/i18n/server";
import { ShippingAddress } from "@/types";
import ShippingAddressForm from "./shipping-address-form";
import { getMyCart } from "@/lib/actions/cart.actions";
import { getMyCheckoutDetails } from "@/lib/data/users";
import CheckoutSteps from "@/components/shared/checkout-steps";

// shipping address page
export async function generateMetadata() {
  const t = await getTranslations("Checkout");
  return { title: t("shippingTitle") };
}

const shippingAddresssPage = async () => {
  const cart = await getMyCart();
  if (!cart || cart.items.length === 0) return redirectLocalized("/cart");

  const user = await getMyCheckoutDetails();

  return (
    <>
      <CheckoutSteps current={1} />
      <ShippingAddressForm address={user.address as ShippingAddress} />
    </>
  );
};

export default shippingAddresssPage;
