"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader, Minus, Plus } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Cart } from "@/types";
import { variantLabelFor } from "@/lib/i18n/catalog-terms";
import { cn, formatCurrency, type SiteLocale } from "@/lib/utils";
import { FREE_SHIPPING_MIN_PRICE } from "@/lib/constants";
import { addItemToCart, removeItemFromCart } from "@/lib/actions/cart.actions";
import type { CartSummary } from "@/lib/data/cart-summary";
import { Button } from "@/components/ui/button";
import CheckoutSteps from "@/components/shared/checkout-steps";
import ProductVisual, { categoryOfPhoto } from "@/components/shared/product/product-visual";
import CouponForm from "./coupon-form";

// Cart page: the lines with quantity steppers, and the order summary with the discount code
const CartTable = ({
  cart,
  summary,
  couponProblem,
}: {
  cart?: Cart;
  summary: Omit<CartSummary, "couponProblem"> | null;
  couponProblem: string | null;
}) => {
  const router = useRouter();
  const t = useTranslations("Cart");
  const tp = useTranslations("Product");
  const locale = useLocale() as SiteLocale;
  const [isPending, startTransition] = useTransition();
  const money = (amount: number | string) => formatCurrency(amount, locale);

  const change = (action: () => Promise<{ success: boolean; message: string }>, fallback: string) =>
    startTransition(async () => {
      const response = await action();
      if (!response.success) {
        toast.error(response.message || fallback);
        return;
      }
      toast.success(response.message);
    });

  if (!cart || cart.items.length === 0 || !summary) {
    return (
      <>
        <CheckoutSteps current={0} className="mt-4" />
        <h1 className="h1-bold mb-4">{t("title")}</h1>
        <p>
          {t("empty")}{" "}
          <Link href="/" className="font-medium underline underline-offset-4">
            {t("goShopping")}
          </Link>
        </p>
      </>
    );
  }

  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const hasSaleItems = cart.items.some((item) => item.onSale);
  const shipping = Number(summary.shippingPrice);
  const toFree = FREE_SHIPPING_MIN_PRICE - (Number(summary.itemsPrice) - Number(summary.discountPrice));

  return (
    <>
      <CheckoutSteps current={0} className="mt-4" />
      <h1 className="h1-bold mb-6">{t("title")}</h1>

      <div className="grid items-start gap-10 lg:grid-cols-[3fr_2fr]">
        <section aria-label={t("item")} className="border-t border-foreground">
          <ul>
            {cart.items.map((item) => (
              <li key={item.variantId} className="flex gap-4 border-b py-5 sm:gap-5">
                <ProductVisual
                  src={item.image}
                  alt=""
                  categorySlug={categoryOfPhoto(item.image)}
                  sizes="112px"
                  className="size-20 shrink-0 rounded-xl sm:size-28"
                  iconClassName="size-8"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link href={`/product/${item.slug}`} className="font-medium hover:underline">
                    {item.name}
                  </Link>
                  {item.variant && <span className="text-[13px] text-muted-foreground">{variantLabelFor(item.variant, locale)}</span>}
                  <div className="mt-auto flex items-center rounded-full border border-input bg-card self-start">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={isPending}
                      aria-label={`${tp("decrease")}: ${item.name}`}
                      onClick={() => change(() => removeItemFromCart(item.variantId), tp("removeFailed"))}
                    >
                      {isPending ? <Loader className="animate-spin" /> : <Minus />}
                    </Button>
                    <span className="tabular min-w-6 text-center text-sm">{item.quantity}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={isPending}
                      aria-label={`${tp("increase")}: ${item.name}`}
                      onClick={() => change(() => addItemToCart({ variantId: item.variantId, quantity: 1 }), tp("addFailed"))}
                    >
                      {isPending ? <Loader className="animate-spin" /> : <Plus />}
                    </Button>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 text-right">
                  <span
                    className={cn(
                      "tabular font-semibold",
                      item.onSale && "rounded-sm bg-tag px-2 py-0.5 font-bold text-tag-foreground",
                    )}
                  >
                    {money(Number(item.price) * item.quantity)}
                  </span>
                  {item.quantity > 1 && <span className="text-[13px] text-muted-foreground">{t("perItem", { price: money(item.price) })}</span>}
                </div>
              </li>
            ))}
          </ul>
          {hasSaleItems && <p className="pt-3 text-[13px] text-muted-foreground">{t("saleNote")}</p>}
        </section>

        <aside aria-labelledby="summary-title" className="space-y-5 rounded-3xl border bg-card p-6">
          <h2 id="summary-title" className="text-3xl font-bold">
            {t("summaryTitle")}
          </h2>

          <CouponForm code={summary.couponCode ?? null} problem={couponProblem} />

          <dl className="tabular space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <dt>{t("subtotalRow", { count })}</dt>
              <dd>{money(summary.itemsPrice)}</dd>
            </div>
            {summary.couponApplied && Number(summary.discountPrice) > 0 && (
              <div className="flex justify-between text-success">
                <dt>
                  {t("discount")} <span className="font-mono">{summary.couponCode}</span>
                </dt>
                <dd>−{money(summary.discountPrice)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>{t("shipping")}</dt>
              <dd>{shipping === 0 ? t("free") : money(shipping)}</dd>
            </div>
            <div className="mt-1 flex justify-between border-t border-foreground pt-3 text-lg font-bold">
              <dt>{t("total")}</dt>
              <dd>{money(summary.totalPrice)}</dd>
            </div>
            <div className="flex justify-between text-[13px] text-muted-foreground">
              <dt>{t("vat")}</dt>
              <dd>{money(summary.taxPrice)}</dd>
            </div>
          </dl>

          <p className="text-[13px] text-muted-foreground">
            {shipping === 0 ? t("freeShippingReached") : t("freeShippingHint", { amount: money(toFree) })}
          </p>

          <Button
            size="lg"
            className="w-full"
            disabled={isPending}
            onClick={() => startTransition(() => router.push("/shipping-address"))}
          >
            {isPending && <Loader className="animate-spin" />}
            {t("checkout")}
          </Button>
          <p className="text-center text-[13px] text-muted-foreground">{t("demoNote")}</p>
        </aside>
      </div>
    </>
  );
};

export default CartTable;
