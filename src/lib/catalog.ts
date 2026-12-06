import type { Product, ProductVariant } from "@/types";

// Pure catalogue rules, shared by the admin actions, the storefront and the
// catalogue data tests.

/** Human names for option and spec keys; translations come with i18n. */
export const OPTION_NAMES: Record<string, string> = {
  size: "Size",
  colour: "Colour",
  valve: "Valve",
  length: "Length",
  wheelSize: "Wheel size",
  side: "Side",
  speed: "Speed",
};

/** Spec keys used by the catalogue data, in the order filters are listed. */
export const SPEC_NAMES: Record<string, string> = {
  power: "Power source",
  lux: "Light output (lux)",
  mount: "Mounting",
  position: "Position",
  art: "ART rating",
  abusLevel: "ABUS security level",
  plugIn: "Takes a plug-in chain",
  puncture: "Puncture protection",
  eBike: "E-bike rating",
  type: "Type",
  volume: "Volume",
  waterproof: "Weather protection",
  material: "Material",
  maxLoad: "Maximum load",
  harness: "Harness",
  maxWeight: "Maximum child weight",
  pumpType: "Pump type",
  valveFit: "Valves",
  pedalType: "Pedal type",
  brakeType: "Brake type",
  use: "Use",
};

export function optionName(key: string | null | undefined) {
  return key ? (OPTION_NAMES[key] ?? SPEC_NAMES[key] ?? key) : "";
}

type OptionRules = { option1Label: string | null; option2Label: string | null };
type VariantOptions = Pick<ProductVariant, "option1" | "option2">;

/**
 * Checks variants against the category's option rules: an option the
 * category uses must be filled in on every variant, an option it does not
 * use must be empty, and a category without options sells exactly one
 * variant per product. Returns the problems found (empty when valid).
 */
export function checkVariantOptions(category: OptionRules, variants: VariantOptions[]): string[] {
  const problems: string[] = [];
  const slots = [
    ["option1", category.option1Label],
    ["option2", category.option2Label],
  ] as const;

  for (const [slot, label] of slots) {
    for (const variant of variants) {
      const value = variant[slot];
      if (label && !value) problems.push(`Every variant needs a ${optionName(label).toLowerCase()}`);
      if (!label && value) problems.push(`This category does not use ${slot === "option1" ? "a first" : "a second"} option ("${value}")`);
    }
  }

  if (!category.option1Label && !category.option2Label && variants.length !== 1) {
    problems.push("Products in this category have exactly one variant");
  }

  return [...new Set(problems)];
}

/** The variant's price, or the product price when it has none. */
export function variantPrice(product: Pick<Product, "price">, variant: Pick<ProductVariant, "price">) {
  return Number(variant.price ?? product.price);
}

/** Lowest and highest selling price across the variants. */
export function priceRange(product: Pick<Product, "price" | "variants">) {
  const prices = product.variants.length ? product.variants.map((v) => variantPrice(product, v)) : [Number(product.price)];
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/**
 * The price a product card shows: the cheapest variant, with its "was" price
 * when that variant is reduced.
 */
export function cardPrice(product: Pick<Product, "price" | "variants">) {
  const { min, max } = priceRange(product);
  const cheapest = product.variants.find((v) => variantPrice(product, v) === min);
  const wasPrice = cheapest?.wasPrice ? Number(cheapest.wasPrice) : null;
  return { min, max, wasPrice, percentOff: wasPrice ? Math.round(((wasPrice - min) / wasPrice) * 100) : 0 };
}

export function totalStock(product: Pick<Product, "variants">) {
  return product.variants.reduce((sum, v) => sum + v.stock, 0);
}

/** The description in the site language, or the English one when there is no translation. */
export function productDescription(product: Pick<Product, "description" | "translations">, locale: string) {
  return product.translations?.find((t) => t.locale === locale)?.description ?? product.description;
}
