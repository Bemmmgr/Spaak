import "dotenv/config";
import { hashSync } from "bcrypt-ts-edge";
import { createPrismaClient } from "./prisma";
import { categories } from "./catalog/categories";
import { products } from "./catalog/products";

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
  { name: "Max", email: "user@example.com", password: hashSync("123456", 10), role: "user" },
];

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

  for (const product of products) {
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) throw new Error(`Unknown category ${product.category} for ${product.slug}`);
    await prisma.product.create({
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
        variants: {
          create: product.variants.map((variant, position) => ({
            sku: variant.sku,
            option1: variant.option1 ?? "",
            option2: variant.option2 ?? "",
            price: variant.price ?? null,
            stock: variant.stock,
            position,
          })),
        },
        specs: {
          create: Object.entries(product.specs ?? {}).flatMap(([key, value]) =>
            (Array.isArray(value) ? value : [value]).map((v) => ({ key, value: v })),
          ),
        },
      },
    });
  }

  await prisma.user.createMany({ data: users });
  await prisma.coupon.createMany({ data: coupons.map((coupon) => ({ ...coupon })) });

  console.log(
    `Seeded ${categories.length} categories with ${categoryIds.size} subcategories, ${products.length} products, ${users.length} users and ${coupons.length} coupons.`,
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
