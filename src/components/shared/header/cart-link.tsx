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
    <Link
      href="/cart"
      aria-label={t("cartCount", { count })}
      className="flex flex-col items-center gap-1 px-1 text-[11px] leading-none font-medium hover:underline"
    >
      <span className="relative">
        <ShoppingBag aria-hidden className="size-5" />
        {count > 0 && (
          <span
            aria-hidden
            className="tabular absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold text-brand-foreground"
          >
            {count}
          </span>
        )}
      </span>
      <span aria-hidden className="hidden sm:inline">
        {t("cart")}
      </span>
    </Link>
  );
};

export default CartLink;
