// Shapes of the catalogue data that the seed script writes.

export type OptionKey = "size" | "colour" | "valve" | "length" | "wheelSize" | "side";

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
  description: string;
  images: string[];
  isFeatured?: boolean;
  /** Facts for filtering; a list means several values (e.g. fits several valves) */
  specs?: Record<string, string | string[]>;
  variants: { sku: string; option1?: string; option2?: string; price?: string; stock: number }[];
};
