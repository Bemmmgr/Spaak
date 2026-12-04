import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "@jest/globals";

// validators pull in utils, which imports an ESM-only package
jest.mock("query-string", () => ({ __esModule: true, default: {} }));
import { categories } from "@/db/catalog/categories";
import { products } from "@/db/catalog/products";
import { checkVariantOptions } from "@/lib/catalog";
import { insetProductsSchema } from "@/lib/validators";

// The catalogue data must follow the same rules as the admin form, so that a
// product breaking its category's option rules is caught before seeding.

const subcategories = new Map(categories.flatMap((parent) => (parent.children ?? []).map((child) => [child.slug, child])));

describe("catalogue data", () => {
  test("every product has an English and a Dutch description", () => {
    const missing = products.filter((p) => !p.description.en || !p.description.nl).map((p) => p.slug);
    expect(missing).toEqual([]);
  });

  test("every image and banner a product points to exists in public/", () => {
    const files = new Set(products.flatMap((p) => [...p.images, ...(p.banner ? [p.banner] : [])]));
    const missing = [...files].filter((file) => !existsSync(path.join(process.cwd(), "public", file)));
    expect(missing).toEqual([]);
  });

  test("slugs and SKUs are unique", () => {
    const slugs = [...categories.map((c) => c.slug), ...subcategories.keys()];
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
    const skus = products.flatMap((p) => p.variants.map((v) => v.sku));
    expect(new Set(skus).size).toBe(skus.length);
  });

  test.each(products.map((p) => [p.slug, p] as const))("%s fits its category", (_, product) => {
    const category = subcategories.get(product.category);
    expect(category).toBeDefined();
    const variants = product.variants.map((v) => ({ option1: v.option1 ?? "", option2: v.option2 ?? "" }));
    expect(checkVariantOptions({ option1Label: category?.option1Label ?? null, option2Label: category?.option2Label ?? null }, variants)).toEqual([]);
  });

  test.each(products.map((p) => [p.slug, p] as const))("%s passes the product form validation", (_, product) => {
    const result = insetProductsSchema.safeParse({
      ...product,
      description: product.description.en,
      categoryId: product.category,
      isFeatured: product.isFeatured ?? false,
      banner: null,
      specs: Object.entries(product.specs ?? {}).flatMap(([key, value]) => (Array.isArray(value) ? value : [value]).map((v) => ({ key, value: v }))),
    });
    expect(result.error?.issues ?? []).toEqual([]);
  });
});

describe("option rules", () => {
  test("an option the category uses must be filled in, an unused one must stay empty", () => {
    expect(checkVariantOptions({ option1Label: "size", option2Label: null }, [{ option1: "", option2: "" }])).toEqual(["Every variant needs a size"]);
    expect(checkVariantOptions({ option1Label: "size", option2Label: null }, [{ option1: "M", option2: "Red" }])).toEqual([
      'This category does not use a second option ("Red")',
    ]);
  });

  test("a category without options sells exactly one variant", () => {
    expect(checkVariantOptions({ option1Label: null, option2Label: null }, [{ option1: "", option2: "" }])).toEqual([]);
    expect(checkVariantOptions({ option1Label: null, option2Label: null }, [{ option1: "", option2: "" }, { option1: "", option2: "" }])).toEqual([
      "Products in this category have exactly one variant",
    ]);
  });
});

describe("Dutch catalogue names", () => {
  test("every category and every spec or option key has a Dutch name", async () => {
    const { categoryName, attributeName } = await import("@/lib/i18n/catalog-terms");
    const slugs = categories.flatMap((c) => [c, ...(c.children ?? [])]);
    expect(slugs.filter((c) => categoryName(c.slug, c.name, "nl") === c.name).map((c) => c.slug)).toEqual([]);
    const keys = new Set([
      ...[...subcategories.values()].flatMap((c) => [c.option1Label, c.option2Label]).filter((k): k is NonNullable<typeof k> => Boolean(k)),
      ...products.flatMap((p) => Object.keys(p.specs ?? {})),
    ]);
    // "Type" is the same word in Dutch
    expect([...keys].filter((k) => k !== "type" && attributeName(k, "nl") === attributeName(k, "en"))).toEqual([]);
  });
});
