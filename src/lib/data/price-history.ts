import "server-only";
import { prisma } from "@/db/prisma";
import { saleFrom, type PricePoint, type Sale } from "@/lib/price-history";

type Db = Pick<typeof prisma, "product" | "priceHistory">;

const cents = (amount: { toString(): string }) => Math.round(Number(amount.toString()) * 100);

/**
 * Writes a history entry for every variant of the product whose effective
 * price (its own, or the product price) differs from its last recorded one.
 * Called after a product is created or saved, inside the same transaction.
 */
export async function recordPriceChanges(db: Db, productId: string, now = new Date()) {
  const product = await db.product.findUnique({
    where: { id: productId },
    select: {
      price: true,
      variants: {
        select: { id: true, price: true, priceHistory: { orderBy: { effectiveFrom: "desc" }, take: 1, select: { price: true } } },
      },
    },
  });
  if (!product) return 0;

  let recorded = 0;
  for (const variant of product.variants) {
    const effective = variant.price ?? product.price;
    const last = variant.priceHistory[0]?.price;
    if (last !== undefined && cents(last) === cents(effective)) continue;
    await db.priceHistory.create({ data: { variantId: variant.id, price: effective.toString(), effectiveFrom: now } });
    recorded++;
  }
  return recorded;
}

/** Replaces each variant's raw history with its current reduction, if any. */
export function withSales<V extends { priceHistory?: PricePoint[] }, P extends { variants: V[] }>(product: P, now = new Date()) {
  return {
    ...product,
    variants: product.variants.map(({ priceHistory, ...variant }) => {
      const sale: Sale | null = priceHistory ? saleFrom(priceHistory, now) : null;
      return { ...variant, wasPrice: sale?.wasPrice ?? null, saleSince: sale?.since ?? null };
    }),
  };
}
