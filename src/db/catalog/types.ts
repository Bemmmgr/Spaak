// Shapes of the catalogue data that the seed script writes.

export type OptionKey = "size" | "colour" | "valve" | "length" | "wheelSize" | "side" | "speed";

export type CatalogCategory = {
  slug: string;
  name: string;
  /** Subcategories; products belong to these */
  children?: CatalogSubcategory[];
};

export type CatalogSubcategory = {
  slug: string;
  name: string;
  option1Label?: OptionKey;
  option2Label?: OptionKey;
};

export type CatalogProduct = {
  slug: string;
  name: string;
  brand: string;
  /** Slug of a subcategory */
  category: string;
  /** Base price in euros, two decimals */
  price: string;
  /** English is the fallback when a translation is missing */
  description: { en: string; nl?: string };
  images: string[];
  /** Listed recently in the demo data (its creation date falls in the last three months) */
  newArrival?: boolean;
  /** Facts for filtering; a list means several values (e.g. fits several valves) */
  specs?: Record<string, string | string[]>;
  variants: { sku: string; option1?: string; option2?: string; price?: string; stock: number }[];
};
