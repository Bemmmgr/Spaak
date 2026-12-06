import "dotenv/config";
import { hashSync } from "bcrypt-ts-edge";
import { createPrismaClient } from "./prisma";
import { categories } from "./catalog/categories";
import { products } from "./catalog/products";
import { demoCreatedAt, demoStock, seedDemoData } from "./demo-data";

// Replaces the development database with the catalogue in src/db/catalog.
const prisma = createPrismaClient();

// Demo discount codes, including one that has expired
const coupons = [
  { code: "WELKOM10", type: "PERCENT", value: 10, minSpend: 25, oncePerCustomer: true },
  { code: "FIETS5", type: "FIXED", value: 5, minSpend: 40, oncePerCustomer: false },
  { code: "GRATISVERZENDING", type: "FREE_SHIPPING", value: 0, minSpend: 15, oncePerCustomer: false },
  { code: "WINTER25", type: "PERCENT", value: 25, minSpend: 0, oncePerCustomer: true, endsAt: new Date("2026-02-28T23:59:59Z") },
] as const;

const users = [
  { name: "Steven", email: "admin@example.com", password: hashSync("123456", 10), role: "admin" },
  { name: "Max de Jong", email: "user@example.com", password: hashSync("123456", 10), role: "user" },
];

const DAY = 24 * 60 * 60 * 1000;
/** The next price ending in ,95 at or above the amount, e.g. 49.94 → 49.95. */
const to95 = (amount: number) => {
  const cents = Math.round(amount * 100);
  return (cents + ((95 - (cents % 100) + 100) % 100)) / 100;
};

/**
 * Past prices for a variant whose price today is `current`:
 * - steady: the same price for four months
 * - cut: a normal price, reduced by about 20% four days ago
 * - raise-then-cut: raised 12 days ago, then cut 3 days ago. The raise does
 *   not count as the "was" price: the page shows the lower price before it.
 */
function priceHistory(current: number, kind: "steady" | "cut" | "raise-then-cut", now: number) {
  const at = (daysAgo: number) => new Date(now - daysAgo * DAY);
  const normal = to95(current / 0.8);
  const point = (price: number, daysAgo: number) => ({ price: price.toFixed(2), effectiveFrom: at(daysAgo) });
  if (kind === "steady") return [point(current, 120)];
  if (kind === "cut") return [point(normal, 120), point(current, 4)];
  return [point(normal, 120), point(to95(normal * 1.1), 12), point(current, 3)];
}

async function main() {
  // Children before parents: order lines, then orders, carts and reviews, then the catalogue
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.review.deleteMany();
  await prisma.productTranslation.deleteMany();
  await prisma.productSpec.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany({ where: { parentId: { not: null } } });
  await prisma.category.deleteMany();
  await prisma.account.deleteMany();
  await prisma.session.deleteMany();
  await prisma.verificationToken.deleteMany();
  await prisma.user.deleteMany();

  const categoryIds = new Map<string, string>();
  for (const [position, parent] of categories.entries()) {
    const created = await prisma.category.create({ data: { slug: parent.slug, name: parent.name, position } });
    for (const [childPosition, child] of (parent.children ?? []).entries()) {
      const sub = await prisma.category.create({
        data: {
          slug: child.slug,
          name: child.name,
          position: childPosition,
          parentId: created.id,
          option1Label: child.option1Label ?? null,
          option2Label: child.option2Label ?? null,
        },
      });
      categoryIds.set(child.slug, sub.id);
    }
  }

  const now = Date.now();
  let reduced = 0;
  for (const [index, product] of products.entries()) {
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) throw new Error(`Unknown category ${product.category} for ${product.slug}`);
    const created = await prisma.product.create({
      data: {
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        categoryId,
        price: product.price,
        description: product.description.en,
        translations: product.description.nl ? { create: [{ locale: "nl", description: product.description.nl }] } : undefined,
        images: product.images,
        isFeatured: product.isFeatured ?? false,
        banner: product.banner ?? null,
        createdAt: demoCreatedAt(index, product.isFeatured ?? false, now),
        variants: {
          create: product.variants.map((variant, position) => ({
            sku: variant.sku,
            option1: variant.option1 ?? "",
            option2: variant.option2 ?? "",
            price: variant.price ?? null,
            stock: demoStock(index, position, variant.stock),
            position,
          })),
        },
        specs: {
          create: Object.entries(product.specs ?? {}).flatMap(([key, value]) =>
            (Array.isArray(value) ? value : [value]).map((v) => ({ key, value: v })),
          ),
        },
      },
      include: { variants: true },
    });

    // Price history relative to today, so a fresh seed always has current
    // offers. The catalogue price is the price now; about one product in six
    // was reduced a few days ago.
    const onSale = index % 6 === 0;
    if (onSale) reduced++;
    await prisma.priceHistory.createMany({
      data: created.variants.flatMap((variant) =>
        priceHistory(Number(variant.price ?? product.price), onSale ? (index % 12 === 0 ? "raise-then-cut" : "cut") : "steady", now).map(
          (point) => ({ variantId: variant.id, ...point }),
        ),
      ),
    });
  }

  await prisma.user.createMany({ data: users });
  await prisma.coupon.createMany({ data: coupons.map((coupon) => ({ ...coupon })) });

  // Customers, orders, returns and reviews, relative to today
  const demoUser = await prisma.user.findFirstOrThrow({ where: { email: "user@example.com" }, select: { id: true, name: true } });
  const demo = await seedDemoData(prisma, { now, demoUser });

  console.log(
    `Seeded ${categories.length} categories with ${categoryIds.size} subcategories, ${products.length} products, ${users.length} users and ${coupons.length} coupons; ${reduced} products are on offer.`,
  );
  console.log(
    `Demo data: ${demo.customers} customers, ${demo.orders} orders, ${demo.withdrawals} returns, ${demo.reviews} reviews.`,
  );
}

main()
  .catch((error) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
