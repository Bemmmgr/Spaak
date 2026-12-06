"use client";

import { useMemo, useState } from "react";
import type { Cart, Product } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import AddToCart from "./add-to-cart";
import ProductPrice from "./product-price";
import SalePrice from "./sale-price";
import { variantPrice } from "@/lib/catalog";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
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
  const locale = useLocale();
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

  return (
    <div className="space-y-4">
      {slots.map(([slot, label]) => (
        <fieldset key={slot} className="space-y-2">
          <legend className="text-sm font-medium">{attributeName(label ?? "", locale)}</legend>
          <div className="flex flex-wrap gap-2">
            {valuesOf(product, slot).map((value) => {
              const other: Slot = slot === "option1" ? "option2" : "option1";
              const match = product.variants.find((v) => v[slot] === value && v[other] === selected[other]);
              const soldOut = match ? match.stock === 0 : !product.variants.some((v) => v[slot] === value && v.stock > 0);
              return (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={selected[slot] === value ? "default" : "outline"}
                  aria-pressed={selected[slot] === value}
                  className={soldOut ? "line-through opacity-60" : undefined}
                  onClick={() => choose(slot, value)}
                >
                  {attributeValue(value, locale)}
                </Button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="flex justify-between gap-4">
        <div>{t("price")}</div>
        <div className="text-right">
          <ProductPrice
            value={variant ? variantPrice(product, variant) : Number(product.price)}
            className={variant?.wasPrice ? "text-destructive" : undefined}
          />
          {variant?.wasPrice && <SalePrice wasPrice={Number(variant.wasPrice)} explain />}
        </div>
      </div>

      <div className="flex justify-between">
        <div>{t("status")}</div>
        {variant && variant.stock > 0 ? (
          <Badge variant="outline">{variant.stock <= LOW_STOCK_THRESHOLD ? t("onlyLeft", { count: variant.stock }) : t("inStock")}</Badge>
        ) : (
          <Badge variant="destructive">{t("outOfStock")}</Badge>
        )}
      </div>

      {variant && variant.stock > 0 && (
        <div className="flex-center">
          <AddToCart cart={cart} variantId={variant.id} />
        </div>
      )}
    </div>
  );
};

export default VariantPicker;
