import "server-only";
import { withSales } from "./price-history";
import { prisma } from "@/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import { LATEST_PRODUCTS_LIMIT, PAGE_SIZE } from "@/lib/constants";
import { converToPlainObject } from "@/lib/utils";
import type { Product } from "@/types";

// Public catalogue reads for Server Components. Not Server Actions.

const CATEGORY_FIELDS = {
  id: true,
  slug: true,
  name: true,
  parentId: true,
  option1Label: true,
  option2Label: true,
} satisfies Prisma.CategorySelect;

export const PRODUCT_INCLUDE = {
  category: { select: { ...CATEGORY_FIELDS, parent: { select: { slug: true, name: true } } } },
  variants: {
    orderBy: { position: "asc" },
    include: { priceHistory: { select: { price: true, effectiveFrom: true }, orderBy: { effectiveFrom: "asc" } } },
  },
  specs: { orderBy: [{ key: "asc" }, { value: "asc" }] },
  translations: { select: { locale: true, description: true } },
} satisfies Prisma.ProductInclude;

// The raw price history stays on the server; pages get each variant's
// current reduction (wasPrice) instead
function toProduct(row: { variants: { priceHistory?: { price: { toString(): string }; effectiveFrom: Date }[] }[] }): Product {
  return converToPlainObject(withSales(row)) as unknown as Product;
}

function toProducts(rows: Parameters<typeof toProduct>[0][]): Product[] {
  return rows.map(toProduct);
}

// Shop pages show products that are not archived
const IN_SHOP = { archivedAt: null } satisfies Prisma.ProductWhereInput;

export async function getLatestProducts() {
  const rows = await prisma.product.findMany({
    where: IN_SHOP,
    take: LATEST_PRODUCTS_LIMIT,
    orderBy: { createdAt: "desc" },
    include: PRODUCT_INCLUDE,
  });
  return toProducts(rows);
}

export async function getFeaturedProducts() {
  const rows = await prisma.product.findMany({
    // The carousel shows the banner image, so a featured product without one is skipped
    where: { ...IN_SHOP, isFeatured: true, banner: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 4,
    include: PRODUCT_INCLUDE,
  });
  return toProducts(rows);
}

/** A product page, archived ones included: links from past orders keep working. */
export async function getProductBySlug(slug: string) {
  const row = await prisma.product.findFirst({ where: { slug }, include: PRODUCT_INCLUDE });
  return row ? toProduct(row) : null;
}

export async function getProductById(productId: string) {
  const row = await prisma.product.findFirst({ where: { id: productId }, include: PRODUCT_INCLUDE });
  return row ? toProduct(row) : null;
}

/** A category matches itself and, for a top-level category, its children. */
function inCategory(slug: string): Prisma.ProductWhereInput {
  return { category: { OR: [{ slug }, { parent: { slug } }] } };
}

export async function searchProducts({
  query,
  limit = PAGE_SIZE,
  page,
  category,
  price,
  rating,
  sort,
}: {
  query: string;
  limit?: number;
  page: number;
  category?: string;
  price?: string;
  rating?: string;
  sort?: string;
}) {
  const where: Prisma.ProductWhereInput = {
    ...(query && query !== "all"
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { brand: { contains: query, mode: "insensitive" } },
            { category: { name: { contains: query, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(category && category !== "all" ? inCategory(category) : {}),
    ...(price && price !== "all"
      ? { price: { gte: Number(price.split("-")[0]), lte: Number(price.split("-")[1]) } }
      : {}),
    ...(rating && rating !== "all" ? { rating: { gte: Number(rating) } } : {}),
  };

  const [rows, dataCount] = await Promise.all([
    prisma.product.findMany({
      where,
      include: PRODUCT_INCLUDE,
      orderBy:
        sort === "lowest"
          ? { price: "asc" }
          : sort === "highest"
            ? { price: "desc" }
            : sort === "rating"
              ? { rating: "desc" }
              : { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return { data: toProducts(rows), totalPage: Math.ceil(dataCount / limit), total: dataCount };
}

/**
 * Every product in one category (a top-level category includes its
 * subcategories) and/or matching a search text, for the filter engine.
 */
export async function listProductsInScope({ categorySlug, q }: { categorySlug?: string; q?: string }) {
  const rows = await prisma.product.findMany({
    where: {
      ...IN_SHOP,
      ...(categorySlug ? inCategory(categorySlug) : {}),
      ...(q
        ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { brand: { contains: q, mode: "insensitive" } }] }
        : {}),
    },
    include: PRODUCT_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
  return toProducts(rows);
}

export type CategoryNode = { id: string; slug: string; name: string; count: number; children: CategoryNode[] };

/** Top-level categories with their children and product counts (a parent counts its children's products). */
export async function listCategories(): Promise<CategoryNode[]> {
  const categories = await prisma.category.findMany({
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: { id: true, slug: true, name: true, parentId: true, _count: { select: { products: { where: IN_SHOP } } } },
  });

  const nodes = new Map<string, CategoryNode>(
    categories.map((c) => [c.id, { id: c.id, slug: c.slug, name: c.name, count: c._count.products, children: [] }]),
  );
  const roots: CategoryNode[] = [];
  for (const c of categories) {
    const node = nodes.get(c.id)!;
    const parent = c.parentId ? nodes.get(c.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  for (const root of roots) root.count += root.children.reduce((sum, child) => sum + child.count, 0);
  return roots;
}

/** Resolves /category/top[/sub] to the category tree, or null when the path does not exist. */
export async function getCategoryPath(slugs: string[]) {
  if (slugs.length < 1 || slugs.length > 2) return null;
  const tree = await listCategories();
  const top = tree.find((c) => c.slug === slugs[0]);
  if (!top) return null;
  const sub = slugs[1] ? top.children.find((c) => c.slug === slugs[1]) : undefined;
  if (slugs[1] && !sub) return null;
  return { top, sub: sub ?? null, tree };
}

/** Leaf categories (the ones products belong to) with their option rules, for the admin form. */
export async function listProductCategories() {
  const categories = await prisma.category.findMany({
    where: { children: { none: {} } },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: { ...CATEGORY_FIELDS, parent: { select: { name: true } } },
  });
  return categories.map((c) => ({ ...c, label: c.parent ? `${c.parent.name} › ${c.name}` : c.name }));
}
