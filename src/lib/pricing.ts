import type { CartItem } from "@/types";
import { FREE_SHIPPING_MIN_PRICE, SHIPPING_PRICE, STANDARD_VAT_RATE } from "./constants";
import { ShopperError } from "./i18n/messages";
import type { CouponType } from "./coupons";
import { saleFrom, type PricePoint } from "./price-history";

/** A line to price; `onSale` items are left out of coupon discounts. */
export type PricedLine = Pick<CartItem, "price" | "quantity"> & { vatRate?: number; onSale?: boolean };

type Money = string | number | { toString(): string };
export type CouponForPricing = { type: CouponType; value: Money } | null;

const cents = (amount: Money) => Math.round(Number(amount.toString()) * 100);
const euros = (amountInCents: number) => (amountInCents / 100).toFixed(2);

/** Shipping for an order of this value: free from the threshold, none for an empty cart. */
export function shippingFor(itemsPrice: number) {
  if (itemsPrice === 0) return 0;
  return itemsPrice >= FREE_SHIPPING_MIN_PRICE ? 0 : SHIPPING_PRICE;
}

/**
 * Splits `total` cents over `weights` in proportion, in whole cents that add
 * up exactly: the cents left after rounding down go to the largest
 * remainders.
 */
export function allocateCents(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (total === 0 || sum === 0) return weights.map(() => 0);
  const raw = weights.map((weight) => (total * weight) / sum);
  const shares = raw.map(Math.floor);
  let left = total - shares.reduce((a, b) => a + b, 0);
  const byRemainder = raw.map((value, index) => ({ index, remainder: value - Math.floor(value) })).sort((a, b) => b.remainder - a.remainder);
  for (const { index } of byRemainder) {
    if (left-- <= 0) break;
    shares[index] += 1;
  }
  return shares;
}

/**
 * Order totals, as two-decimal strings, and each line's share of the coupon
 * discount. Prices include VAT, so the total is items minus discount plus
 * shipping, and `taxPrice` is the VAT already inside it: per rate,
 * gross × rate / (100 + rate), after the discount. Shipping is taxed like the
 * goods it carries, split over the rates in proportion to their value. Free
 * shipping is judged on the value after the discount.
 */
export function priceOrder(items: PricedLine[], coupon: CouponForPricing = null) {
  const lineCents = items.map((item) => cents(item.price) * item.quantity);
  const itemsCents = lineCents.reduce((a, b) => a + b, 0);
  const eligibleCents = items.reduce((sum, item, i) => (item.onSale ? sum : sum + lineCents[i]), 0);

  let discountCents = 0;
  if (coupon?.type === "PERCENT") discountCents = Math.round((eligibleCents * Number(coupon.value.toString())) / 100);
  if (coupon?.type === "FIXED") discountCents = Math.min(cents(coupon.value), eligibleCents);
  const lineDiscounts = allocateCents(
    discountCents,
    items.map((item, i) => (item.onSale ? 0 : lineCents[i])),
  );

  const netCents = itemsCents - discountCents;
  // Nothing to ship for an empty cart; otherwise the threshold is judged on
  // what the customer pays for the items
  const shippingCents =
    itemsCents === 0 || coupon?.type === "FREE_SHIPPING" || netCents >= cents(FREE_SHIPPING_MIN_PRICE) ? 0 : cents(SHIPPING_PRICE);

  const grossByRate = new Map<number, number>();
  items.forEach((item, i) => {
    const rate = item.vatRate ?? STANDARD_VAT_RATE;
    grossByRate.set(rate, (grossByRate.get(rate) ?? 0) + lineCents[i] - lineDiscounts[i]);
  });
  let taxCents = 0;
  for (const [rate, gross] of grossByRate) {
    const share = netCents === 0 ? 0 : gross / netCents;
    taxCents += Math.round(((gross + shippingCents * share) * rate) / (100 + rate));
  }

  return {
    itemsPrice: euros(itemsCents),
    discountPrice: euros(discountCents),
    shippingPrice: euros(shippingCents),
    taxPrice: euros(taxCents),
    totalPrice: euros(netCents + shippingCents),
    eligibleCents,
    lineDiscounts: lineDiscounts.map(euros),
  };
}

/** Totals without a coupon, as stored on the cart. */
export function calcPrice(items: PricedLine[]) {
  const { itemsPrice, shippingPrice, taxPrice, totalPrice } = priceOrder(items);
  return { itemsPrice, shippingPrice, taxPrice, totalPrice };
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
  product: {
    name: string;
    slug: string;
    images: string[];
    price: string | number | { toString(): string };
    vatRate?: number;
    archivedAt?: Date | string | null;
  };
  /** When given, a current reduction marks the line as on sale */
  priceHistory?: PricePoint[];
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
    onSale: variant.priceHistory ? saleFrom(variant.priceHistory) !== null : false,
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
    // A variant that is gone, or whose product was taken out of the shop
    if (!variant || variant.product.archivedAt) {
      throw new ShopperError("noLongerAvailable", `${item.name} is no longer available`, { name: item.name });
    }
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
