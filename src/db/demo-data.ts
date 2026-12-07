import { randomUUID } from "node:crypto";
import type { createPrismaClient } from "./prisma";
import { priceOrder, variantLabel } from "../lib/pricing";
import { saleFrom, type PricePoint } from "../lib/price-history";
import { checkCoupon, type CouponRule } from "../lib/coupons";
import { newOrderNumber, newWithdrawalNumber } from "../lib/order-number";
import { withdrawalAmounts } from "../lib/orders/withdrawal";
import { DEMO_PAYMENT_PREFIX, PAYMENT_WINDOW_MINUTES } from "../lib/constants";

// Demo data that makes the shop look like it has been trading for a while:
// customers, three months of orders in every status, returns, coupon use
// and reviews from people who received what they review. Everything is
// generated relative to the moment the seed runs, with a fixed random seed,
// so each run tells the same story ending "today".
//
// Amounts go through the shop's own pricing (VAT per rate, shipping,
// coupons, reductions in force on the order date), so the admin dashboard,
// orders and refunds add up.

type Db = ReturnType<typeof createPrismaClient>;

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

/** Deterministic random numbers (mulberry32). */
export function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Random = ReturnType<typeof random>;
const between = (r: Random, min: number, max: number) => min + r() * (max - min);
const int = (r: Random, min: number, max: number) => Math.floor(between(r, min, max + 1));
const pick = <T>(r: Random, list: readonly T[]) => list[Math.floor(r() * list.length)];

// --- catalogue touches, used while the catalogue is created ---------------

/** When a product came into the shop: spread over the past year, featured ones more recent. */
export function demoCreatedAt(index: number, newArrival: boolean, now: number) {
  const r = random(1000 + index);
  return new Date(now - (newArrival ? between(r, 10, 90) : between(r, 20, 365)) * DAY);
}

/** About one product in six is on offer, and the six change every offers round. */
export function onOfferInRound(productIndex: number, round: number) {
  return (productIndex + round) % 6 === 0;
}

/** A few variants run low and a couple are sold out, so stock warnings show. */
export function demoStock(productIndex: number, variantIndex: number, stock: number) {
  if (variantIndex !== 0) return stock;
  if (productIndex % 29 === 7) return 0;
  if (productIndex % 13 === 4) return 1 + (productIndex % 4);
  return stock;
}

// --- people ---------------------------------------------------------------

const FIRST = ["Anna", "Daan", "Sanne", "Lars", "Emma", "Bram", "Fleur", "Jesse", "Lotte", "Thijs", "Noor", "Sem", "Iris", "Ruben", "Eva", "Milan", "Julia", "Luuk", "Sophie", "Joost"];
const LAST = ["de Vries", "Jansen", "Bakker", "Visser", "Smit", "Meijer", "de Boer", "Mulder", "de Groot", "Bos", "Vos", "Peters", "Hendriks", "van Dijk", "Dekker", "Brouwer", "de Wit", "Dijkstra", "Smits", "van Leeuwen"];
const PLACES = [
  ["Amsterdam", 10],
  ["Utrecht", 35],
  ["Rotterdam", 30],
  ["Den Haag", 25],
  ["Groningen", 97],
  ["Leiden", 23],
  ["Haarlem", 20],
  ["Eindhoven", 56],
  ["Nijmegen", 65],
  ["Delft", 26],
  ["Zwolle", 80],
  ["Amersfoort", 38],
] as const;
const STREETS = ["Kerkstraat", "Molenweg", "Lindelaan", "Stationsweg", "Dorpsstraat", "Julianalaan", "Beukenlaan", "Schoolstraat", "Wilhelminastraat", "Esdoornlaan"];
const LETTERS = "ABCEGHJKLMNPRTVWXZ";

function demoAddress(r: Random, fullName: string) {
  const [city, prefix] = pick(r, PLACES);
  const postalCode = `${prefix}${int(r, 10, 99)} ${pick(r, [...LETTERS])}${pick(r, [...LETTERS])}`;
  return { fullName, streetAddress: `${pick(r, STREETS)} ${int(r, 1, 180)}`, city, postalCode, country: "Nederland" };
}

// --- reviews --------------------------------------------------------------

const REVIEWS: Record<"nl" | "en", Record<number, [string, string][]>> = {
  nl: {
    5: [
      ["Precies wat ik zocht", "Goed gemaakt en snel geleverd. Doet wat het moet doen."],
      ["Top kwaliteit", "Gebruik het nu een paar weken dagelijks op weg naar werk. Geen klachten."],
      ["Aanrader", "Makkelijk te monteren en ziet er netjes uit op de fiets."],
      ["Erg tevreden", "Prima prijs voor deze kwaliteit, zou het zo weer kopen."],
    ],
    4: [
      ["Goed product", "Werkt goed. Montage kostte iets meer tijd dan verwacht."],
      ["Prima", "Degelijk en stevig. Kleur is iets donkerder dan op de foto."],
      ["Doet wat het belooft", "Na een maand in de regen nog steeds in orde."],
    ],
    3: [
      ["Redelijk", "Op zich in orde, maar de instructies waren onduidelijk."],
      ["Gemiddeld", "Werkt, maar voelt minder stevig aan dan ik had gehoopt."],
    ],
    2: [["Valt tegen", "Paste niet goed op mijn fiets, moest het aanpassen."]],
    1: [["Niet tevreden", "Ging na twee weken al stuk. Jammer."]],
  },
  en: {
    5: [
      ["Exactly what I needed", "Well made and arrived quickly. Does the job."],
      ["Great quality", "Been using it daily on my commute for a few weeks. No complaints."],
      ["Recommended", "Easy to fit and looks tidy on the bike."],
    ],
    4: [
      ["Good product", "Works well. Fitting took a bit longer than expected."],
      ["Solid", "Sturdy and well finished. Slightly darker than in the photo."],
    ],
    3: [["Okay", "Does the job, but the instructions could be clearer."]],
    2: [["Disappointing", "Did not fit my bike well, had to adjust it."]],
    1: [["Not happy", "Broke after two weeks. Shame."]],
  },
};

function demoRating(r: Random) {
  const x = r();
  return x < 0.5 ? 5 : x < 0.8 ? 4 : x < 0.9 ? 3 : x < 0.96 ? 2 : 1;
}

// --- orders ---------------------------------------------------------------

type CatalogVariant = {
  id: string;
  sku: string;
  option1: string;
  option2: string;
  price: { toString(): string } | null;
  priceHistory: PricePoint[];
  product: { id: string; name: string; slug: string; images: string[]; price: { toString(): string }; vatRate: number };
};

/** The price in force on a date, from the variant's history. */
function priceOn(variant: CatalogVariant, at: Date) {
  const points = variant.priceHistory
    .filter((p) => new Date(p.effectiveFrom) <= at)
    .sort((a, b) => new Date(a.effectiveFrom).getTime() - new Date(b.effectiveFrom).getTime());
  return (points.at(-1)?.price ?? variant.price ?? variant.product.price).toString();
}

type Plan = "auto" | "delivered" | "shipped" | "paid";

export async function seedDemoData(db: Db, { now, demoUser }: { now: number; demoUser: { id: string; name: string } }) {
  const r = random(42);
  const passwordHash = (await db.user.findFirst({ where: { id: demoUser.id }, select: { password: true } }))?.password ?? null;

  // Customers, each with a default address; the demo account gets two
  const customers = FIRST.map((first, i) => {
    const name = `${first} ${LAST[i]}`;
    return {
      id: randomUUID(),
      name,
      email: `${first}.${LAST[i].replace(/\s+/g, "")}@example.com`.toLowerCase(),
      password: passwordHash,
      role: "user",
      createdAt: new Date(now - between(r, 100, 400) * DAY),
    };
  });
  await db.user.createMany({ data: customers });

  const addressOf = new Map<string, ReturnType<typeof demoAddress>>();
  const addresses = [...customers, demoUser].map((customer) => {
    const address = demoAddress(r, customer.name);
    addressOf.set(customer.id, address);
    return { ...address, userId: customer.id, isDefault: true };
  });
  addresses.push({ ...demoAddress(r, demoUser.name), userId: demoUser.id, isDefault: false });
  await db.address.createMany({ data: addresses });

  // The catalogue with price history, and popularity: a few products sell a lot
  const variants: CatalogVariant[] = await db.productVariant.findMany({
    where: { product: { archivedAt: null } },
    select: {
      id: true,
      sku: true,
      option1: true,
      option2: true,
      price: true,
      priceHistory: { select: { price: true, effectiveFrom: true } },
      product: { select: { id: true, name: true, slug: true, images: true, price: true, vatRate: true } },
    },
  });
  const productIds = [...new Set(variants.map((v) => v.product.id))].sort(() => r() - 0.5);
  const weight = new Map(productIds.map((id, rank) => [id, 1 / Math.pow(rank + 1, 0.8)]));
  const totalWeight = [...weight.values()].reduce((a, b) => a + b, 0);
  const pickProduct = () => {
    let x = r() * totalWeight;
    for (const [id, w] of weight) if ((x -= w) <= 0) return id;
    return productIds[0];
  };
  const variantsOf = (productId: string) => variants.filter((v) => v.product.id === productId);

  const coupons = await db.coupon.findMany();
  const couponUses = new Map<string, number>();
  const customerCouponUses = new Map<string, number>();

  const orders: Record<string, unknown>[] = [];
  const orderItems: Record<string, unknown>[] = [];
  const events: Record<string, unknown>[] = [];
  const redemptions: Record<string, unknown>[] = [];
  const delivered: { id: string; userId: string; deliveredAt: Date; shippingPrice: string; lines: { variantId: string; productId: string; qty: number; price: string; discount: string; name: string; variant: string; orderId: string }[]; paymentMethod: string }[] = [];

  const makeOrder = (userId: string, createdAt: Date, plan: Plan) => {
    const orderId = randomUUID();

    // One to three lines, mostly one
    const lineCount = r() < 0.6 ? 1 : r() < 0.75 ? 2 : 3;
    const chosen = new Map<string, CatalogVariant>();
    while (chosen.size < lineCount) {
      const variant = pick(r, variantsOf(pickProduct()));
      chosen.set(variant.id, variant);
    }
    const lines = [...chosen.values()].map((variant) => ({
      variant,
      price: priceOn(variant, createdAt),
      vatRate: variant.product.vatRate,
      quantity: r() < 0.85 ? 1 : 2,
      onSale: saleFrom(variant.priceHistory, createdAt) !== null,
    }));

    // Now and then a discount code that applies on that day
    let coupon: (typeof coupons)[number] | null = null;
    if (r() < 0.18 && coupons.length) {
      const candidate = pick(r, coupons);
      const key = `${candidate.id}:${userId}`;
      try {
        checkCoupon(candidate as unknown as CouponRule, {
          eligibleCents: priceOrder(lines).eligibleCents,
          customerUses: customerCouponUses.get(key) ?? 0,
          now: createdAt,
        });
        coupon = candidate;
      } catch {
        coupon = null;
      }
    }
    const { lineDiscounts, eligibleCents: _eligible, ...totals } = priceOrder(lines, coupon);
    const itemRows = lines.map((line, index) => ({
      orderId,
      productId: line.variant.product.id,
      variantId: line.variant.id,
      variant: variantLabel(line.variant),
      sku: line.variant.sku,
      qty: line.quantity,
      price: line.price,
      discount: lineDiscounts[index],
      vatRate: line.vatRate,
      name: line.variant.product.name,
      slug: line.variant.product.slug,
      image: line.variant.product.images[0] ?? "",
    }));
    orderItems.push(...itemRows);

    const ageDays = (now - createdAt.getTime()) / DAY;
    const paymentMethod = r() < 0.75 ? "Stripe" : "PayPal";
    const user = customers.find((c) => c.id === userId) ?? { email: "user@example.com" };
    const expiresAt = new Date(createdAt.getTime() + PAYMENT_WINDOW_MINUTES * MINUTE);

    // About one order in twenty was never paid and expired
    if (plan === "auto" && r() < 0.05) {
      orders.push({
        id: orderId,
        orderNumber: newOrderNumber(),
        userId,
        shippingAddress: addressOf.get(userId),
        paymentMethod,
        ...totals,
        couponCode: null,
        status: "CANCELLED",
        expiresAt,
        cancelledAt: expiresAt,
        cancelReason: "EXPIRED",
        createdAt,
      });
      events.push(
        { orderId, fromStatus: null, toStatus: "PENDING_PAYMENT", actor: "customer", createdAt },
        { orderId, fromStatus: "PENDING_PAYMENT", toStatus: "CANCELLED", actor: "system", note: "Payment window ran out", createdAt: expiresAt },
      );
    } else {
      const paidAt = new Date(createdAt.getTime() + between(r, 1, 6) * MINUTE);
      let status: "PAID" | "SHIPPED" | "DELIVERED" =
        plan === "delivered" ? "DELIVERED" : plan === "shipped" ? "SHIPPED" : plan === "paid" ? "PAID" : ageDays > 6 ? "DELIVERED" : ageDays > 2 ? (r() < 0.7 ? "DELIVERED" : "SHIPPED") : r() < 0.6 ? "PAID" : "SHIPPED";
      let shippedAt = status === "PAID" ? null : new Date(paidAt.getTime() + between(r, 4, 30) * HOUR);
      let deliveredAt = status === "DELIVERED" && shippedAt ? new Date(shippedAt.getTime() + between(r, 18, 48) * HOUR) : null;
      // Nothing happens in the future
      if (deliveredAt && deliveredAt.getTime() > now) {
        deliveredAt = null;
        status = "SHIPPED";
      }
      if (shippedAt && shippedAt.getTime() > now) {
        shippedAt = null;
        status = "PAID";
      }
      const carrier = r() < 0.8 ? "PostNL" : "DHL";
      const digits = (n: number) => Array.from({ length: n }, () => int(r, 0, 9)).join("");
      const paymentId = `${DEMO_PAYMENT_PREFIX}${paymentMethod === "Stripe" ? "pi" : "paypal"}_${orderId.slice(0, 8)}`;

      orders.push({
        id: orderId,
        orderNumber: newOrderNumber(),
        userId,
        shippingAddress: addressOf.get(userId),
        paymentMethod,
        paymentResult: { id: paymentId, status: "COMPLETED", email_address: user.email, pricePaid: totals.totalPrice },
        stripePaymentIntentId: paymentMethod === "Stripe" ? paymentId : null,
        ...totals,
        couponCode: coupon?.code ?? null,
        status,
        expiresAt,
        paidAt,
        carrier: shippedAt ? carrier : null,
        trackingNumber: shippedAt ? (carrier === "PostNL" ? `3SSPK${digits(9)}` : `JVGL${digits(16)}`) : null,
        shippedAt,
        deliveredAt,
        createdAt,
      });
      events.push(
        { orderId, fromStatus: null, toStatus: "PENDING_PAYMENT", actor: "customer", createdAt },
        { orderId, fromStatus: "PENDING_PAYMENT", toStatus: "PAID", actor: "payment", createdAt: paidAt },
      );
      if (shippedAt) events.push({ orderId, fromStatus: "PAID", toStatus: "SHIPPED", actor: "admin", createdAt: shippedAt });
      if (deliveredAt) events.push({ orderId, fromStatus: "SHIPPED", toStatus: "DELIVERED", actor: "admin", createdAt: deliveredAt });

      if (coupon) {
        redemptions.push({ couponId: coupon.id, orderId, userId, createdAt });
        couponUses.set(coupon.id, (couponUses.get(coupon.id) ?? 0) + 1);
        const key = `${coupon.id}:${userId}`;
        customerCouponUses.set(key, (customerCouponUses.get(key) ?? 0) + 1);
      }

      if (deliveredAt) {
        delivered.push({
          id: orderId,
          userId,
          deliveredAt,
          shippingPrice: totals.shippingPrice,
          paymentMethod,
          lines: itemRows,
        });
      }
    }
  };

  // About 150 orders over 90 days, busier towards today, in shop hours
  for (let i = 0; i < 150; i++) {
    const daysAgo = 90 * Math.pow(r(), 1.3);
    const day = new Date(now - daysAgo * DAY);
    day.setUTCHours(int(r, 6, 21), int(r, 0, 59));
    const createdAt = day.getTime() > now - HOUR ? new Date(now - between(r, 2, 20) * HOUR) : day;
    makeOrder(pick(r, customers).id, createdAt, "auto");
  }

  // The demo account: something to review and withdraw from, and a parcel underway
  makeOrder(demoUser.id, new Date(now - 45 * DAY), "delivered");
  makeOrder(demoUser.id, new Date(now - 6 * DAY), "delivered");
  makeOrder(demoUser.id, new Date(now - 30 * HOUR), "shipped");

  await db.order.createMany({ data: orders as never[] });
  await db.orderItem.createMany({ data: orderItems as never[] });
  await db.orderEvent.createMany({ data: events as never[] });
  await db.couponRedemption.createMany({ data: redemptions as never[] });
  for (const [couponId, count] of couponUses) {
    await db.coupon.update({ where: { id: couponId }, data: { usedCount: count } });
  }

  // Returns: a few customers withdrew within the 14 days; most are refunded,
  // two wait for their parcel to come back
  const recent = delivered.filter((o) => o.userId !== demoUser.id && now - o.deliveredAt.getTime() < 12 * DAY).slice(0, 5);
  const withdrawals: Record<string, unknown>[] = [];
  const withdrawalItems: Record<string, unknown>[] = [];
  const refunds: Record<string, unknown>[] = [];
  const withdrawnOrders = new Set<string>();
  recent.forEach((order, index) => {
    const full = index % 2 === 0;
    const first = order.lines[0];
    const selection = full ? order.lines.map((l) => ({ variantId: l.variantId, qty: l.qty })) : [{ variantId: first.variantId, qty: 1 }];
    const amounts = withdrawalAmounts(
      { status: "DELIVERED", deliveredAt: order.deliveredAt, shippingPrice: order.shippingPrice, orderItems: order.lines, withdrawals: [] },
      selection,
    );
    const customer = customers.find((c) => c.id === order.userId)!;
    const withdrawalId = randomUUID();
    const requestedAt = new Date(Math.min(order.deliveredAt.getTime() + between(r, 1, 4) * DAY, now - 2 * HOUR));
    const open = index >= 3;
    const receivedAt = open ? null : new Date(Math.min(requestedAt.getTime() + 3 * DAY, now - HOUR));

    withdrawals.push({
      id: withdrawalId,
      number: newWithdrawalNumber(),
      orderId: order.id,
      status: open ? "REQUESTED" : "REFUNDED",
      name: customer.name,
      email: customer.email,
      locale: "nl",
      reason: pick(r, ["CHANGED_MIND", "DOES_NOT_FIT", null]),
      itemsAmount: amounts.itemsAmount,
      shippingAmount: amounts.shippingAmount,
      requestedAt,
      receivedAt,
      refundedAt: receivedAt,
    });
    withdrawalItems.push(
      ...amounts.lines.map((line) => ({ withdrawalId, variantId: line.variantId, qty: line.qty, price: line.price, name: line.name, variant: line.variant })),
    );
    if (!open) {
      refunds.push({
        orderId: order.id,
        withdrawalId,
        provider: order.paymentMethod === "PayPal" ? "paypal" : "stripe",
        providerRefundId: `${DEMO_PAYMENT_PREFIX}refund_${withdrawalId.slice(0, 8)}`,
        amount: amounts.total,
        status: "SUCCEEDED",
        reason: "WITHDRAWAL",
        createdAt: receivedAt,
      });
    }
    withdrawnOrders.add(order.id);
  });
  await db.withdrawal.createMany({ data: withdrawals as never[] });
  await db.withdrawalItem.createMany({ data: withdrawalItems as never[] });
  await db.refund.createMany({ data: refunds as never[] });

  // Reviews from customers who received the product, a while after delivery
  const reviewed = new Set<string>();
  const reviews: Record<string, unknown>[] = [];
  for (const order of delivered) {
    if (withdrawnOrders.has(order.id) || order.userId === demoUser.id) continue;
    for (const line of order.lines) {
      const key = `${order.userId}:${line.productId}`;
      if (reviewed.has(key) || r() > 0.4) continue;
      const createdAt = new Date(order.deliveredAt.getTime() + between(r, 1, 12) * DAY);
      if (createdAt.getTime() > now) continue;
      reviewed.add(key);
      const rating = demoRating(r);
      const [title, description] = pick(r, REVIEWS[r() < 0.7 ? "nl" : "en"][rating]);
      reviews.push({ userId: order.userId, productId: line.productId, rating, title, description, isVerifiedPurchase: true, createdAt });
    }
  }
  await db.review.createMany({ data: reviews as never[] });
  await db.$executeRaw`
    UPDATE "Product" p
    SET "rating" = COALESCE((SELECT ROUND(AVG(r."rating")::numeric, 2) FROM "Review" r WHERE r."productId" = p."id"), 0),
        "numReviews" = (SELECT COUNT(*) FROM "Review" r WHERE r."productId" = p."id")`;

  return {
    customers: customers.length,
    orders: orders.length,
    withdrawals: withdrawals.length,
    reviews: reviews.length,
  };
}
