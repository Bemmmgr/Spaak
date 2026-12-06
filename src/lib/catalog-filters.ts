import type { Product, ProductVariant } from "@/types";
import { OPTION_NAMES, SPEC_NAMES, optionName, variantPrice } from "./catalog";

// Filtering, facet counts, sorting and paging for the category and search
// pages. Pure functions over the products in scope (one category, or one
// search), so the rules can be tested without a database. At this catalogue
// size the scope is loaded whole; a much larger shop would move the same
// rules into SQL or a search engine.

export const CATALOG_PAGE_SIZE = 24;

export const SORTS = ["relevance", "newest", "price-asc", "price-desc", "rating"] as const;
export type Sort = (typeof SORTS)[number];

/** Price buckets in whole euros: min inclusive, max exclusive. */
export const PRICE_BUCKETS = [
  { value: "0-25", min: 0, max: 25 },
  { value: "25-50", min: 25, max: 50 },
  { value: "50-100", min: 50, max: 100 },
  { value: "100-200", min: 100, max: 200 },
  { value: "200-", min: 200, max: Infinity },
] as const;

/** Parameters with a fixed meaning; every other parameter filters on a spec or variant option. */
/** Rating thresholds offered as filters: "4 stars and up", "3 stars and up" */
export const RATING_STEPS = [4, 3] as const;

const RESERVED = new Set(["q", "category", "brand", "price", "stock", "sale", "rating", "sort", "page"]);
const FACET_KEY = /^[a-zA-Z][a-zA-Z0-9]*$/;

export type Filters = {
  q: string;
  /** Top-level category slug; only the search page filters on it */
  category: string;
  brands: string[];
  prices: string[];
  inStock: boolean;
  /** Only variants that are reduced right now */
  onSale: boolean;
  /** Average rating at least this many stars; 0 for any */
  minRating: number;
  /** Spec or option key → accepted values */
  facets: Record<string, string[]>;
  sort: Sort;
  page: number;
};

export type SearchParams = Record<string, string | string[] | undefined>;

const values = (value: string | string[] | undefined) =>
  [...new Set((Array.isArray(value) ? value : value === undefined ? [] : [value]).map((v) => v.trim()).filter(Boolean))];

const first = (value: string | string[] | undefined) => values(value)[0] ?? "";

export function parseFilters(params: SearchParams): Filters {
  const q = first(params.q);
  const requestedSort = first(params.sort) as Sort;
  const sort = SORTS.includes(requestedSort) && !(requestedSort === "relevance" && !q) ? requestedSort : q ? "relevance" : "newest";
  const page = Number.parseInt(first(params.page), 10);
  const facets: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(params)) {
    if (RESERVED.has(key) || !FACET_KEY.test(key)) continue;
    const accepted = values(value);
    if (accepted.length) facets[key] = accepted;
  }
  return {
    q,
    // The header search sends "all" when no category is chosen
    category: first(params.category) === "all" ? "" : first(params.category),
    brands: values(params.brand),
    prices: values(params.price).filter((p) => PRICE_BUCKETS.some((b) => b.value === p)),
    inStock: first(params.stock) === "1",
    onSale: first(params.sale) === "1",
    minRating: (RATING_STEPS as readonly number[]).includes(Number(first(params.rating))) ? Number(first(params.rating)) : 0,
    facets,
    sort,
    page: Number.isFinite(page) && page > 1 ? page : 1,
  };
}

/** Query string for the filters, in a stable order and without defaults. */
export function filtersToQuery(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  for (const brand of filters.brands) params.append("brand", brand);
  for (const price of filters.prices) params.append("price", price);
  if (filters.inStock) params.set("stock", "1");
  if (filters.onSale) params.set("sale", "1");
  if (filters.minRating) params.set("rating", String(filters.minRating));
  for (const key of Object.keys(filters.facets).sort()) {
    for (const value of filters.facets[key]) params.append(key, value);
  }
  if (filters.sort !== (filters.q ? "relevance" : "newest")) params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

const toggled = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

/** The filters after switching one facet value on or off; any change goes back to page 1. */
export function toggleFilter(filters: Filters, key: string, value: string): Filters {
  const next: Filters = { ...filters, facets: { ...filters.facets }, page: 1 };
  if (key === "brand") next.brands = toggled(filters.brands, value);
  else if (key === "price") next.prices = toggled(filters.prices, value);
  else if (key === "stock") next.inStock = !filters.inStock;
  else if (key === "sale") next.onSale = !filters.onSale;
  else if (key === "rating") next.minRating = filters.minRating === Number(value) ? 0 : Number(value);
  else if (key === "category") next.category = filters.category === value ? "" : value;
  else {
    const list = toggled(filters.facets[key] ?? [], value);
    if (list.length) next.facets[key] = list;
    else delete next.facets[key];
  }
  return next;
}

export function hasFilters(filters: Filters) {
  return Boolean(
    filters.category || filters.brands.length || filters.prices.length || filters.inStock || filters.onSale || filters.minRating || Object.keys(filters.facets).length,
  );
}

/** Keeps the search text and sort order, drops every filter. */
export function clearFilters(filters: Filters): Filters {
  return { ...filters, category: "", brands: [], prices: [], inStock: false, onSale: false, minRating: 0, facets: {}, page: 1 };
}

// --- matching -------------------------------------------------------------

/** The option slot a key fills for this product, if the key is one of its category's options. */
function optionSlot(product: Product, key: string): "option1" | "option2" | null {
  if (product.category.option1Label === key) return "option1";
  if (product.category.option2Label === key) return "option2";
  return null;
}

function topCategorySlug(product: Product) {
  return product.category.parent?.slug ?? product.category.slug;
}

function matchesText(product: Product, q: string) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return product.name.toLowerCase().includes(needle) || product.brand.toLowerCase().includes(needle);
}

function inBuckets(price: number, buckets: string[]) {
  return buckets.some((value) => {
    const bucket = PRICE_BUCKETS.find((b) => b.value === value);
    return bucket ? price >= bucket.min && price < bucket.max : false;
  });
}

/**
 * A variant matches when it has every selected option value, is in stock if
 * asked, and its own price falls in a selected bucket. Checking these on one
 * variant means "47-622, in stock" finds a tyre whose 47-622 size is in stock.
 */
function variantMatches(product: Product, variant: ProductVariant, filters: Filters) {
  for (const [key, accepted] of Object.entries(filters.facets)) {
    const slot = optionSlot(product, key);
    if (slot && !accepted.includes(variant[slot])) return false;
  }
  if (filters.inStock && variant.stock <= 0) return false;
  if (filters.onSale && !variant.wasPrice) return false;
  if (filters.prices.length && !inBuckets(variantPrice(product, variant), filters.prices)) return false;
  return true;
}

/** Variants of the product that satisfy the filters; the product matches when there is at least one. */
export function matchingVariants(product: Product, filters: Filters): ProductVariant[] {
  if (!matchesText(product, filters.q)) return [];
  if (filters.category && topCategorySlug(product) !== filters.category) return [];
  if (filters.brands.length && !filters.brands.includes(product.brand)) return [];
  if (filters.minRating && Number(product.rating) < filters.minRating) return [];
  for (const [key, accepted] of Object.entries(filters.facets)) {
    if (optionSlot(product, key)) continue;
    if (!product.specs.some((spec) => spec.key === key && accepted.includes(spec.value))) return [];
  }
  return product.variants.filter((variant) => variantMatches(product, variant, filters));
}

// --- facets ---------------------------------------------------------------

export type FacetValue = { value: string; count: number; selected: boolean };
export type Facet = { key: string; label: string; values: FacetValue[] };

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
function compareValues(a: string, b: string) {
  const sa = SIZE_ORDER.indexOf(a);
  const sb = SIZE_ORDER.indexOf(b);
  if (sa >= 0 && sb >= 0) return sa - sb;
  return collator.compare(a, b);
}

/** Every value a product offers for a key: its spec values, or the options of its variants. */
function valuesOf(product: Product, key: string): string[] {
  const slot = optionSlot(product, key);
  if (slot) return product.variants.map((v) => v[slot]).filter(Boolean);
  return product.specs.filter((s) => s.key === key).map((s) => s.value);
}

function countWith(products: Product[], filters: Filters) {
  return products.filter((p) => matchingVariants(p, filters).length > 0).length;
}

/**
 * Builds one facet. Each value is counted with the other facets applied and
 * this facet replaced by that single value, so counts show what a click
 * would add rather than shrinking to the current selection.
 */
function facet(
  products: Product[],
  filters: Filters,
  key: string,
  label: string,
  allValues: string[],
  selected: string[],
  withValue: (value: string) => Filters,
): Facet {
  return {
    key,
    label,
    values: allValues.map((value) => ({
      value,
      count: countWith(products, withValue(value)),
      selected: selected.includes(value),
    })),
  };
}

export type FacetOptions = {
  /** Show spec and option facets; off on an unscoped search, where they would mix every category */
  detailed: boolean;
  /** Offer a category facet with these top-level categories (search page) */
  categories?: { slug: string; name: string }[];
};

/**
 * Leaves out facets that cannot narrow anything down: a list with a single
 * value across the whole scope (one brand in a search for "axa"), or "In
 * stock only" when every matching product is in stock. A facet the shopper
 * has used always stays, so it can be undone.
 */
export function buildFacets(products: Product[], filters: Filters, options: FacetOptions): Facet[] {
  return buildAllFacets(products, filters, options).filter((facet) => {
    if (facet.values.some((v) => v.selected)) return true;
    if (facet.key === "stock") return facet.values[0].count < countWith(products, filters);
    // Offered only when some, but not all, of the results are reduced
    if (facet.key === "sale") return facet.values[0].count > 0 && facet.values[0].count < countWith(products, filters);
    // Hidden until some products have been rated
    if (facet.key === "rating") return facet.values.some((v) => v.count > 0);
    return facet.values.length > 1;
  });
}

function buildAllFacets(products: Product[], filters: Filters, options: FacetOptions): Facet[] {
  const facets: Facet[] = [];

  if (options.categories) {
    const present = new Set(products.map(topCategorySlug));
    const offered = options.categories.filter((c) => present.has(c.slug));
    facets.push(
      facet(products, filters, "category", "Category", offered.map((c) => c.slug), filters.category ? [filters.category] : [], (value) => ({
        ...filters,
        category: value,
      })),
    );
  }

  const brands = [...new Set(products.map((p) => p.brand))].sort(compareValues);
  facets.push(facet(products, filters, "brand", "Brand", brands, filters.brands, (value) => ({ ...filters, brands: [value] })));

  const prices = PRICE_BUCKETS.map((b) => b.value).filter((value) =>
    products.some((p) => p.variants.some((v) => inBuckets(variantPrice(p, v), [value]))),
  );
  facets.push(facet(products, filters, "price", "Price", prices, filters.prices, (value) => ({ ...filters, prices: [value] })));

  facets.push(facet(products, filters, "stock", "Availability", ["1"], filters.inStock ? ["1"] : [], () => ({ ...filters, inStock: true })));
  facets.push(facet(products, filters, "sale", "Offers", ["1"], filters.onSale ? ["1"] : [], () => ({ ...filters, onSale: true })));

  // "4 stars and up": one threshold at a time
  facets.push(
    facet(products, filters, "rating", "Rating", RATING_STEPS.map(String), filters.minRating ? [String(filters.minRating)] : [], (value) => ({
      ...filters,
      minRating: Number(value),
    })),
  );

  if (options.detailed) {
    const keys = new Set<string>();
    for (const p of products) {
      if (p.category.option1Label) keys.add(p.category.option1Label);
      if (p.category.option2Label) keys.add(p.category.option2Label);
      for (const s of p.specs) keys.add(s.key);
    }
    const known = [...Object.keys(OPTION_NAMES), ...Object.keys(SPEC_NAMES)];
    const ordered = [...keys].sort((a, b) => (known.indexOf(a) + 1 || 99) - (known.indexOf(b) + 1 || 99) || a.localeCompare(b));
    for (const key of ordered) {
      const all = [...new Set(products.flatMap((p) => valuesOf(p, key)))].sort(compareValues);
      const selected = filters.facets[key] ?? [];
      facets.push(
        facet(products, filters, key, optionName(key), all, selected, (value) => ({ ...filters, facets: { ...filters.facets, [key]: [value] } })),
      );
    }
  }

  return facets;
}

// --- results --------------------------------------------------------------

function relevance(product: Product, q: string) {
  const needle = q.toLowerCase();
  const name = product.name.toLowerCase();
  if (name.startsWith(needle)) return 3;
  if (name.split(/\s+/).some((word) => word.startsWith(needle))) return 2;
  if (name.includes(needle)) return 1;
  return 0;
}

export type CatalogResult = {
  items: Product[];
  total: number;
  page: number;
  pageCount: number;
  facets: Facet[];
};

export function queryCatalog(products: Product[], filters: Filters, options: FacetOptions): CatalogResult {
  const matches = products
    .map((product) => ({ product, variants: matchingVariants(product, filters) }))
    .filter((m) => m.variants.length > 0);

  // Price sorting uses the cheapest matching variant, so a size filter sorts by that size's price
  const lowest = (m: (typeof matches)[number]) => Math.min(...m.variants.map((v) => variantPrice(m.product, v)));
  const newest = (a: (typeof matches)[number], b: (typeof matches)[number]) =>
    new Date(b.product.createdAt).getTime() - new Date(a.product.createdAt).getTime() || a.product.name.localeCompare(b.product.name);

  matches.sort((a, b) => {
    switch (filters.sort) {
      case "price-asc":
        return lowest(a) - lowest(b) || newest(a, b);
      case "price-desc":
        return lowest(b) - lowest(a) || newest(a, b);
      case "relevance":
        return relevance(b.product, filters.q) - relevance(a.product, filters.q) || newest(a, b);
      case "rating":
        return Number(b.product.rating) - Number(a.product.rating) || b.product.numReviews - a.product.numReviews || newest(a, b);
      default:
        return newest(a, b);
    }
  });

  const total = matches.length;
  const pageCount = Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);
  return {
    items: matches.slice((page - 1) * CATALOG_PAGE_SIZE, page * CATALOG_PAGE_SIZE).map((m) => m.product),
    total,
    page,
    pageCount,
    facets: buildFacets(products, filters, options),
  };
}
