import { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShippingAddress } from "@/types";
import ShippingAddressForm from "./shipping-address-form";
import { getMyCart } from "@/lib/actions/cart.actions";
import { getMyCheckoutDetails } from "@/lib/data/users";
import CheckoutSteps from "@/components/shared/checkout-steps";

// shipping address page
export const metadata: Metadata = {
  title: "Shipping Address",
};

const shippingAddresssPage = async () => {
  const cart = await getMyCart();
  if (!cart || cart.items.length === 0) redirect("/cart");

  const user = await getMyCheckoutDetails();

  return (
    <>
      <CheckoutSteps current={1} />
      <ShippingAddressForm address={user.address as ShippingAddress} />
    </>
  );
};

export default shippingAddresssPage;
