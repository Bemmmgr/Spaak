import type { CartItem } from "@/types";
import { FREE_SHIPPING_MIN_PRICE, SHIPPING_PRICE, TAX_RATE } from "./constants";
import { round2 } from "./utils";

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

type CatalogProduct = { id: string; name: string; slug: string; images: string[]; price: string | number; stock: number };

/**
 * Rebuilds cart lines from the catalogue: name, image and price come from the
 * product, only the product and quantity from the cart. Throws when a product
 * is gone or does not have enough stock.
 */
export function priceCartItems(items: Pick<CartItem, "productId" | "name" | "quantity">[], products: CatalogProduct[]): CartItem[] {
  const byId = new Map(products.map((product) => [product.id, product]));
  return items.map((item) => {
    const product = byId.get(item.productId);
    if (!product) throw new Error(`${item.name} is no longer available`);
    if (product.stock < item.quantity) {
      throw new Error(product.stock > 0 ? `Only ${product.stock} of ${product.name} left in stock` : `${product.name} is out of stock`);
    }
    return {
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: product.images[0] ?? "",
      price: Number(product.price).toFixed(2),
      quantity: item.quantity,
    };
  });
}

/** Compares an amount reported by a payment provider with the order total, to the cent. */
export function amountMatches(paid: string | number, expected: string | number) {
  return Math.round(Number(paid) * 100) === Math.round(Number(expected) * 100);
}
