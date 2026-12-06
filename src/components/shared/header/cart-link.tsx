import { ShoppingBag } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getMyCart } from "@/lib/actions/cart.actions";

// Cart link with the number of items in it
const CartLink = async () => {
  const t = await getTranslations("Header");
  const cart = await getMyCart();
  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <Link href="/cart" aria-label={t("cartCount", { count })} className="relative flex items-center gap-1.5 p-1 font-medium hover:underline">
      <ShoppingBag aria-hidden className="size-5" />
      <span aria-hidden className="hidden sm:inline">
        {t("cart")}
      </span>
      {count > 0 && (
        <span
          aria-hidden
          className="tabular absolute -top-1.5 left-3.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-semibold text-brand-foreground"
        >
          {count}
        </span>
      )}
    </Link>
  );
};

export default CartLink;
