import { getTranslations } from "next-intl/server";
import CartTable from "./cart-table";
import { getMyCart } from "@/lib/actions/cart.actions";
import { getSessionUser } from "@/lib/auth-guard";
import { cartSummary } from "@/lib/data/cart-summary";

// cart page
export async function generateMetadata() {
  const t = await getTranslations("Cart");
  return { title: t("title") };
}

const CartPage = async () => {
  const cart = await getMyCart();
  const viewer = await getSessionUser();
  const summary = cart ? await cartSummary(cart, viewer?.id) : null;
  const ta = await getTranslations("Actions");
  const couponProblem = summary?.couponProblem ? ta(summary.couponProblem.key, summary.couponProblem.values) : null;

  return (
    <>
      <CartTable cart={cart} summary={summary} couponProblem={couponProblem} />
    </>
  );
};

export default CartPage;
