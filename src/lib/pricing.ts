import type { CartItem } from "@/types";
import { FREE_SHIPPING_MIN_PRICE, SHIPPING_PRICE, STANDARD_VAT_RATE } from "./constants";
import { round2 } from "./utils";
import { ShopperError } from "./i18n/messages";

type PricedLine = Pick<CartItem, "price" | "quantity"> & { vatRate?: number };

/** Shipping for an order of this value: free from the threshold, none for an empty cart. */
export function shippingFor(itemsPrice: number) {
  if (itemsPrice === 0) return 0;
  return itemsPrice >= FREE_SHIPPING_MIN_PRICE ? 0 : SHIPPING_PRICE;
}

/**
 * Order totals for a list of lines, as two-decimal strings. Prices include
 * VAT, so the total is items plus shipping and `taxPrice` is the VAT already
 * inside it: per rate, gross × rate / (100 + rate). Shipping is taxed like the
 * goods it carries, split over the rates in proportion to their value.
 */
export function calcPrice(items: PricedLine[]) {
  const grossByRate = new Map<number, number>();
  for (const item of items) {
    const rate = item.vatRate ?? STANDARD_VAT_RATE;
    grossByRate.set(rate, (grossByRate.get(rate) ?? 0) + Number(item.price) * item.quantity);
  }
  const itemsPrice = round2([...grossByRate.values()].reduce((a, b) => a + b, 0));
  const shippingPrice = shippingFor(itemsPrice);

  let taxPrice = 0;
  for (const [rate, gross] of grossByRate) {
    const share = itemsPrice === 0 ? 0 : gross / itemsPrice;
    taxPrice += round2(((gross + shippingPrice * share) * rate) / (100 + rate));
  }

  return {
    itemsPrice: itemsPrice.toFixed(2),
    shippingPrice: shippingPrice.toFixed(2),
    taxPrice: round2(taxPrice).toFixed(2),
    totalPrice: round2(itemsPrice + shippingPrice).toFixed(2),
  };
}

/** A variant as read from the catalogue, with the product it belongs to. */
export type CatalogVariant = {
  id: string;
  productId: string;
  sku: string;
  option1: string;
  option2: string;
  price: string | number | { toString(): string } | null;
  stock: number;
  product: { name: string; slug: string; images: string[]; price: string | number | { toString(): string }; vatRate?: number };
};

/** "28 x 1.50 / Black", or "" for a product without options. */
export function variantLabel(variant: { option1: string; option2: string }) {
  return [variant.option1, variant.option2].filter(Boolean).join(" / ");
}

/** The variant's own price, or the product price when it has none. */
export function unitPrice(variant: Pick<CatalogVariant, "price" | "product">) {
  return Number(variant.price ?? variant.product.price).toFixed(2);
}

/** Builds a cart line from the catalogue: only the variant and quantity come from the caller. */
export function cartLine(variant: CatalogVariant, quantity: number): CartItem {
  return {
    productId: variant.productId,
    variantId: variant.id,
    name: variant.product.name,
    variant: variantLabel(variant),
    slug: variant.product.slug,
    image: variant.product.images[0] ?? "",
    price: unitPrice(variant),
    vatRate: variant.product.vatRate ?? STANDARD_VAT_RATE,
    quantity,
  };
}

/**
 * Rebuilds cart lines from the catalogue. Throws when a variant is gone or
 * does not have enough stock.
 */
export function priceCartItems(items: Pick<CartItem, "variantId" | "name" | "quantity">[], variants: CatalogVariant[]): CartItem[] {
  const byId = new Map(variants.map((variant) => [variant.id, variant]));
  return items.map((item) => {
    const variant = byId.get(item.variantId);
    if (!variant) throw new ShopperError("noLongerAvailable", `${item.name} is no longer available`, { name: item.name });
    const label = [variant.product.name, variantLabel(variant)].filter(Boolean).join(", ");
    if (variant.stock < item.quantity) {
      throw variant.stock > 0
        ? new ShopperError("onlyLeftInStock", `Only ${variant.stock} of ${label} left in stock`, { count: variant.stock, name: label })
        : new ShopperError("soldOut", `${label} is out of stock`, { name: label });
    }
    return cartLine(variant, item.quantity);
  });
}

/** Compares an amount reported by a payment provider with the order total, to the cent. */
export function amountMatches(paid: string | number, expected: string | number) {
  return Math.round(Number(paid) * 100) === Math.round(Number(expected) * 100);
}
