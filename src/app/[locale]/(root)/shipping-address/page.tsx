import { getTranslations } from "next-intl/server";
import { redirectLocalized } from "@/i18n/server";
import { getMyCart } from "@/lib/actions/cart.actions";
import { listMyAddresses } from "@/lib/data/addresses";
import CheckoutSteps from "@/components/shared/checkout-steps";
import AddressPicker from "./address-picker";

export async function generateMetadata() {
  const t = await getTranslations("Checkout");
  return { title: t("shippingTitle") };
}

// Checkout step 1: where the order goes
const ShippingAddressPage = async () => {
  const cart = await getMyCart();
  if (!cart || cart.items.length === 0) return redirectLocalized("/cart");

  const addresses = await listMyAddresses();

  return (
    <>
      <CheckoutSteps current={1} />
      <AddressPicker addresses={addresses} />
    </>
  );
};

export default ShippingAddressPage;
