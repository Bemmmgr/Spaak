"use client";

import { useMemo, useState } from "react";
import type { Cart, Product } from "@/types";
import { cn, formatCurrency, type SiteLocale } from "@/lib/utils";
import AddToCart from "./add-to-cart";
import ProductPrice from "./product-price";
import SalePrice from "./sale-price";
import { variantPrice } from "@/lib/catalog";
import { FREE_SHIPPING_MIN_PRICE, LOW_STOCK_THRESHOLD, SHIPPING_PRICE, WITHDRAWAL_DAYS } from "@/lib/constants";
import { useLocale, useTranslations } from "next-intl";
import { attributeName, attributeValue } from "@/lib/i18n/catalog-terms";

type Slot = "option1" | "option2";

/** Unique values of one option, in variant order. */
function valuesOf(product: Product, slot: Slot) {
  return [...new Set(product.variants.map((v) => v[slot]).filter(Boolean))];
}

// Choose size, colour or whatever the category's options are, then add that variant to the cart
const VariantPicker = ({ product, cart }: { product: Product; cart?: Cart }) => {
  const t = useTranslations("Product");
  const locale = useLocale() as SiteLocale;
  const firstAvailable = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [selected, setSelected] = useState({ option1: firstAvailable?.option1 ?? "", option2: firstAvailable?.option2 ?? "" });

  const slots = useMemo(
    () =>
      ([
        ["option1", product.category.option1Label],
        ["option2", product.category.option2Label],
      ] as const).filter(([, label]) => label),
    [product],
  );

  const variant = product.variants.find((v) => v.option1 === selected.option1 && v.option2 === selected.option2);

  const choose = (slot: Slot, value: string) => {
    const next = { ...selected, [slot]: value };
    // Keep the other option if that combination exists, otherwise take the first one that does
    const exact = product.variants.find((v) => v.option1 === next.option1 && v.option2 === next.option2);
    const fallback = product.variants.find((v) => v[slot] === value && v.stock > 0) ?? product.variants.find((v) => v[slot] === value);
    const chosen = exact ?? fallback;
    if (chosen) setSelected({ option1: chosen.option1, option2: chosen.option2 });
  };

  const stock = variant?.stock ?? 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <ProductPrice
            value={variant ? variantPrice(product, variant) : Number(product.price)}
            sale={Boolean(variant?.wasPrice)}
            size="lg"
          />
          {variant?.wasPrice && <SalePrice wasPrice={Number(variant.wasPrice)} />}
        </div>
        <p className="text-[13px] text-muted-foreground">
          {variant?.wasPrice ? `${t("lowestPrice30")} · ` : ""}
          {t("inclVat")}
        </p>
      </div>

      {slots.map(([slot, label]) => (
        <fieldset key={slot} className="space-y-2.5">
          <legend className="mb-2.5 text-sm font-semibold">
            {attributeName(label ?? "", locale)}
            {selected[slot] && <span className="font-normal">: {attributeValue(selected[slot], locale)}</span>}
          </legend>
          <div className="flex flex-wrap gap-2">
            {valuesOf(product, slot).map((value) => {
              const other: Slot = slot === "option1" ? "option2" : "option1";
              const match = product.variants.find((v) => v[slot] === value && v[other] === selected[other]);
              const soldOut = match ? match.stock === 0 : !product.variants.some((v) => v[slot] === value && v.stock > 0);
              const active = selected[slot] === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => choose(slot, value)}
                  className={cn(
                    "rounded-full border bg-card px-4 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active ? "border-foreground font-medium ring-1 ring-foreground" : "border-input hover:border-foreground",
                    soldOut && "border-dashed text-muted-foreground line-through",
                  )}
                >
                  {attributeValue(value, locale)}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="space-y-1.5 rounded-2xl border bg-card p-4 text-sm">
        <p className="flex items-center gap-2.5 font-semibold">
          <span
            aria-hidden
            className={cn("size-2.5 rounded-full", stock === 0 ? "bg-destructive" : stock <= LOW_STOCK_THRESHOLD ? "bg-tag" : "bg-success")}
          />
          {stock === 0 ? t("outOfStock") : stock <= LOW_STOCK_THRESHOLD ? t("onlyLeft", { count: stock }) : t("inStock")}
        </p>
        <p className="text-muted-foreground">
          {t("shippingNote", {
            fee: formatCurrency(SHIPPING_PRICE, locale),
            min: formatCurrency(FREE_SHIPPING_MIN_PRICE, locale).replace(/[.,]00$/, ""),
          })}
        </p>
        <p className="text-muted-foreground">{t("withdrawNote", { days: WITHDRAWAL_DAYS })}</p>
      </div>

      {variant && stock > 0 && <AddToCart cart={cart} variantId={variant.id} />}
    </div>
  );
};

export default VariantPicker;
