import { getTranslations } from "next-intl/server";
import CartTable from "./cart-table";
import { getMyCart } from "@/lib/actions/cart.actions";

// cart page
export async function generateMetadata() {
  const t = await getTranslations("Cart");
  return { title: t("title") };
}

const CartPage = async () => {
  const cart = await getMyCart();

  return (
    <>
      <CartTable cart={cart} />
    </>
  );
};

export default CartPage;
