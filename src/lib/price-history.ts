// Reductions under the EU Omnibus rule (Prijsaanduidingsbesluit, enforced by
// the ACM): a price shown as reduced must be compared with the lowest price
// of the 30 days before the reduction. Pure, so pages, the cart and tests
// share it.
//
// - A reduction is the latest price change, when it lowered the price below
//   that 30-day lowest price. A raise just before a cut therefore does not
//   become the "was" price.
// - The reduction is shown for SALE_SHOWN_DAYS; after that the price is
//   simply the price.
// - Not handled: a series of cuts in one promotion may keep the price from
//   before the first cut. Each cut here is compared on its own.

type Money = string | number | { toString(): string };

export type PricePoint = { price: Money; effectiveFrom: Date | string };

export const OMNIBUS_DAYS = 30;
export const SALE_SHOWN_DAYS = 30;

const DAY = 24 * 60 * 60 * 1000;
const cents = (amount: Money) => Math.round(Number(amount.toString()) * 100);
const euros = (amountInCents: number) => (amountInCents / 100).toFixed(2);

export type Sale = { price: string; wasPrice: string; since: string; percentOff: number };

/** The current reduction from a variant's price history, or null. */
export function saleFrom(history: PricePoint[], now = new Date()): Sale | null {
  const points = history
    .map((point) => ({ cents: cents(point.price), at: new Date(point.effectiveFrom) }))
    .filter((point) => point.at <= now)
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  if (points.length < 2) return null;

  const current = points[points.length - 1];
  if (now.getTime() - current.at.getTime() > SALE_SHOWN_DAYS * DAY) return null;

  // Prices in force during the 30 days before the change: the one in force
  // when the window opened, and any set during it
  const windowStart = current.at.getTime() - OMNIBUS_DAYS * DAY;
  const earlier = points.slice(0, -1);
  let opening = -1;
  earlier.forEach((point, index) => {
    if (point.at.getTime() <= windowStart) opening = index;
  });
  const inWindow = earlier.filter((point, index) => index === opening || point.at.getTime() > windowStart);
  if (inWindow.length === 0) return null;

  const lowest = Math.min(...inWindow.map((point) => point.cents));
  if (current.cents >= lowest) return null;

  return {
    price: euros(current.cents),
    wasPrice: euros(lowest),
    since: current.at.toISOString(),
    percentOff: Math.round(((lowest - current.cents) / lowest) * 100),
  };
}
