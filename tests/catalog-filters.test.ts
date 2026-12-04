import { describe, expect, test } from "@jest/globals";
import type { Product } from "@/types";
import {
  CATALOG_PAGE_SIZE,
  clearFilters,
  filtersToQuery,
  parseFilters,
  queryCatalog,
  toggleFilter,
  type Filters,
} from "@/lib/catalog-filters";

// Small catalogue: two tyres (size and colour options), two lights (specs only)

type Spec = [string, string];
type V = { id: string; option1?: string; option2?: string; price?: string | null; stock: number };

function product(id: string, opts: {
  brand: string;
  top: string;
  sub: string;
  option1Label?: string;
  option2Label?: string;
  price: string;
  specs?: Spec[];
  variants: V[];
  createdAt: string;
}): Product {
  return {
    id,
    name: `${opts.brand} ${id}`,
    slug: id,
    brand: opts.brand,
    description: "",
    images: [],
    price: opts.price,
    rating: "0",
    numReviews: 0,
    isFeatured: false,
    banner: null,
    createdAt: new Date(opts.createdAt),
    category: {
      id: opts.sub,
      slug: opts.sub,
      name: opts.sub,
      parentId: opts.top,
      option1Label: opts.option1Label ?? null,
      option2Label: opts.option2Label ?? null,
      parent: { slug: opts.top, name: opts.top },
    },
    variants: opts.variants.map((v, position) => ({
      id: v.id,
      productId: id,
      sku: v.id,
      option1: v.option1 ?? "",
      option2: v.option2 ?? "",
      price: v.price ?? null,
      stock: v.stock,
      position,
    })),
    specs: (opts.specs ?? []).map(([key, value]) => ({ productId: id, key, value })),
  } as unknown as Product;
}

const tyreA = product("marathon", {
  brand: "Schwalbe",
  top: "tyres-tubes",
  sub: "tyres",
  option1Label: "size",
  option2Label: "colour",
  price: "30.00",
  specs: [["puncture", "SmartGuard"]],
  variants: [
    { id: "m37", option1: "37-622", option2: "Black", stock: 5 },
    // 47-622 costs more and is sold out
    { id: "m47", option1: "47-622", option2: "Black", price: "60.00", stock: 0 },
  ],
  createdAt: "2026-01-01",
});
const tyreB = product("contact", {
  brand: "Continental",
  top: "tyres-tubes",
  sub: "tyres",
  option1Label: "size",
  option2Label: "colour",
  price: "40.00",
  specs: [["puncture", "SafetyPlus"]],
  variants: [
    { id: "c47", option1: "47-622", option2: "Black", stock: 3 },
    { id: "c47g", option1: "47-622", option2: "Grey", stock: 1 },
  ],
  createdAt: "2026-02-01",
});
const lightA = product("greenline", {
  brand: "AXA",
  top: "lights",
  sub: "front-lights",
  price: "20.00",
  specs: [["power", "Battery (USB)"]],
  variants: [{ id: "g", stock: 10 }],
  createdAt: "2026-03-01",
});
const lightB = product("iqx", {
  brand: "Busch+Müller",
  top: "lights",
  sub: "front-lights",
  price: "90.00",
  specs: [["power", "Dynamo"]],
  variants: [{ id: "i", stock: 0 }],
  createdAt: "2026-04-01",
});
const all = [tyreA, tyreB, lightA, lightB];

const filters = (params: Record<string, string | string[]> = {}) => parseFilters(params);
const slugs = (f: Filters, products = all) => queryCatalog(products, f, { detailed: true }).items.map((p) => p.slug);
const facet = (f: Filters, key: string, products = all) =>
  Object.fromEntries(queryCatalog(products, f, { detailed: true }).facets.find((x) => x.key === key)!.values.map((v) => [v.value, v.count]));

describe("filters in the URL", () => {
  test("parse reads repeated values, ignores unknown prices and keeps facet keys", () => {
    const f = filters({ brand: ["AXA", "Spanninga"], price: ["0-25", "bogus"], stock: "1", size: "47-622", page: "2" });
    expect(f).toMatchObject({ brands: ["AXA", "Spanninga"], prices: ["0-25"], inStock: true, facets: { size: ["47-622"] }, page: 2 });
  });

  test("defaults: newest without search text, relevance with it, and category 'all' means none", () => {
    expect(filters().sort).toBe("newest");
    expect(filters({ q: "lock" }).sort).toBe("relevance");
    expect(filters({ sort: "relevance" }).sort).toBe("newest");
    expect(filters({ category: "all" }).category).toBe("");
  });

  test("the query string round-trips in a stable order and leaves out defaults", () => {
    const f = filters({ size: "47-622", brand: "Schwalbe", stock: "1", sort: "newest", page: "1" });
    const query = filtersToQuery(f);
    expect(query).toBe("?brand=Schwalbe&stock=1&size=47-622");
    expect(parseFilters(Object.fromEntries(new URLSearchParams(query.slice(1))))).toEqual(f);
  });

  test("toggling a value adds or removes it and returns to page 1", () => {
    const f = { ...filters({ brand: "AXA" }), page: 3 };
    expect(toggleFilter(f, "brand", "Spanninga")).toMatchObject({ brands: ["AXA", "Spanninga"], page: 1 });
    expect(toggleFilter(f, "brand", "AXA").brands).toEqual([]);
    expect(toggleFilter(f, "size", "37-622").facets).toEqual({ size: ["37-622"] });
    expect(toggleFilter(toggleFilter(f, "size", "37-622"), "size", "37-622").facets).toEqual({});
  });

  test("clearing keeps the search text and sort", () => {
    const f = filters({ q: "axa", brand: "AXA", sort: "price-asc", power: "Dynamo" });
    expect(clearFilters(f)).toMatchObject({ q: "axa", sort: "price-asc", brands: [], facets: {} });
  });
});

describe("matching", () => {
  test("values within one facet are alternatives; different facets must all hold", () => {
    expect(slugs(filters({ brand: ["AXA", "Schwalbe"] })).sort()).toEqual(["greenline", "marathon"]);
    expect(slugs(filters({ brand: ["AXA", "Schwalbe"], power: "Battery (USB)" }))).toEqual(["greenline"]);
  });

  test("options, stock and price are checked on the same variant", () => {
    // Marathon has a 47-622 but it is sold out, so only Contact matches
    expect(slugs(filters({ size: "47-622", stock: "1" }))).toEqual(["contact"]);
    // Marathon's 47-622 costs 60, outside 25-50
    expect(slugs(filters({ size: "47-622", price: "25-50" }))).toEqual(["contact"]);
    expect(slugs(filters({ size: "47-622", price: "50-100" }))).toEqual(["marathon"]);
  });

  test("a spec filter excludes products that do not have the spec at all", () => {
    expect(slugs(filters({ puncture: "SmartGuard" }))).toEqual(["marathon"]);
  });

  test("search text matches name or brand, and the category facet limits to one top category", () => {
    expect(slugs(filters({ q: "busch" }))).toEqual(["iqx"]);
    expect(slugs(filters({ category: "lights" })).sort()).toEqual(["greenline", "iqx"]);
  });
});

describe("facet counts", () => {
  test("a facet's counts ignore its own selection but respect the others", () => {
    const f = filters({ brand: "AXA" });
    // Brand counts stay as if no brand were picked
    expect(facet(f, "brand")).toEqual({ AXA: 1, "Busch+Müller": 1, Continental: 1, Schwalbe: 1 });
    // Power counts apply the brand filter
    expect(facet(f, "power")).toEqual({ "Battery (USB)": 1, Dynamo: 0 });
  });

  test("option values are counted per variant together with stock", () => {
    expect(facet(filters({ stock: "1" }), "size")).toEqual({ "37-622": 1, "47-622": 1 });
    expect(facet(filters(), "size")).toEqual({ "37-622": 1, "47-622": 2 });
  });

  test("price buckets count products with a variant in the range", () => {
    expect(facet(filters(), "price")).toEqual({ "0-25": 1, "25-50": 2, "50-100": 2 });
  });

  test("availability counts products with a variant in stock, and is hidden when everything is in stock", () => {
    expect(facet(filters(), "stock")).toEqual({ "1": 3 });
    const keys = queryCatalog([tyreB, lightA], filters(), { detailed: true }).facets.map((f) => f.key);
    expect(keys).not.toContain("stock");
  });

  test("brand and price lists with a single value are hidden unless selected", () => {
    const keys = (f: Filters) => queryCatalog([lightA], f, { detailed: true }).facets.map((x) => x.key);
    expect(keys(filters())).toEqual([]);
    expect(keys(filters({ brand: "AXA" }))).toEqual(["brand"]);
  });

  test("spec facets are left out of an unscoped search, and single-value facets are hidden", () => {
    const keys = queryCatalog(all, filters(), { detailed: false }).facets.map((f) => f.key);
    expect(keys).toEqual(["brand", "price", "stock"]);
    const lightKeys = queryCatalog([lightA, lightB], filters(), { detailed: true }).facets.map((f) => f.key);
    expect(lightKeys).toContain("power");
    expect(queryCatalog([lightA], filters(), { detailed: true }).facets.map((f) => f.key)).not.toContain("power");
  });
});

describe("sorting and paging", () => {
  test("newest first by default; price sorts use the cheapest matching variant", () => {
    expect(slugs(filters())).toEqual(["iqx", "greenline", "contact", "marathon"]);
    expect(slugs(filters({ sort: "price-asc" }))).toEqual(["greenline", "marathon", "contact", "iqx"]);
    // With 47-622 selected, Marathon costs 60 and moves after Contact at 40
    expect(slugs(filters({ size: "47-622", sort: "price-desc" }))).toEqual(["marathon", "contact"]);
  });

  test("relevance puts names that start with the search text first", () => {
    expect(slugs(filters({ q: "schwalbe" }))).toEqual(["marathon"]);
  });

  test("pages hold a fixed number of products and a page past the end shows the last page", () => {
    const many = Array.from({ length: CATALOG_PAGE_SIZE + 5 }, (_, i) =>
      product(`p${i}`, { brand: "AXA", top: "lights", sub: "front-lights", price: "10.00", variants: [{ id: `v${i}`, stock: 1 }], createdAt: `2026-01-${String((i % 28) + 1).padStart(2, "0")}` }),
    );
    const second = queryCatalog(many, filters({ page: "2" }), { detailed: true });
    expect(second).toMatchObject({ total: CATALOG_PAGE_SIZE + 5, page: 2, pageCount: 2 });
    expect(second.items).toHaveLength(5);
    expect(queryCatalog(many, filters({ page: "9" }), { detailed: true }).page).toBe(2);
  });
});
