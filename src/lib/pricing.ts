import type { CartItem } from "@/types";
import { FREE_SHIPPING_MIN_PRICE, SHIPPING_PRICE, TAX_RATE } from "./constants";
import { round2 } from "./utils";
import { ShopperError } from "./i18n/messages";

/** Order totals for a list of items, as two-decimal strings. */
export function calcPrice(items: Pick<CartItem, "price" | "quantity">[]) {
  const itemsPrice = round2(items.reduce((acc, item) => acc + Number(item.price) * item.quantity, 0));
  const shippingPrice = round2(itemsPrice === 0 ? 0 : itemsPrice > FREE_SHIPPING_MIN_PRICE ? 0 : SHIPPING_PRICE);
  const taxPrice = round2(TAX_RATE * itemsPrice);
  const totalPrice = round2(itemsPrice + taxPrice + shippingPrice);

  return {
    itemsPrice: itemsPrice.toFixed(2),
    shippingPrice: shippingPrice.toFixed(2),
    taxPrice: taxPrice.toFixed(2),
    totalPrice: totalPrice.toFixed(2),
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
  product: { name: string; slug: string; images: string[]; price: string | number | { toString(): string } };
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
