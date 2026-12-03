import type { CatalogProduct } from "../types";

import { placeholder as photos } from "../images";

// Tyres and locks from the first catalogue sketch; they move into their own
// files when those categories are filled in.
const placeholder = photos("starter");

export const starter: CatalogProduct[] = [
  {
    slug: "schwalbe-marathon-plus",
    name: "Schwalbe Marathon Plus",
    brand: "Schwalbe",
    category: "tyres",
    price: "39.95",
    description: { en: "Puncture-protected touring and city tyre with a reflective sidewall stripe." },
    images: placeholder,
    isFeatured: true,
    specs: { wheelSize: "28 inch", puncture: "SmartGuard" },
    variants: [
      { sku: "SCH-MPLUS-37622-BR", option1: "37-622", option2: "Black-Reflex", stock: 25 },
      { sku: "SCH-MPLUS-40622-BR", option1: "40-622", option2: "Black-Reflex", stock: 18 },
      { sku: "SCH-MPLUS-47622-BR", option1: "47-622", option2: "Black-Reflex", price: "42.95", stock: 6 },
    ],
  },
  {
    slug: "schwalbe-inner-tube-28",
    name: "Schwalbe inner tube 28 inch",
    brand: "Schwalbe",
    category: "inner-tubes",
    price: "7.95",
    description: { en: "Butyl inner tube for 28 inch wheels." },
    images: placeholder,
    specs: { wheelSize: "28 inch" },
    variants: [
      { sku: "SCH-TUBE-28-DV", option1: "28-47/622", option2: "Dunlop", stock: 60 },
      { sku: "SCH-TUBE-28-SV", option1: "28-47/622", option2: "Presta", stock: 45 },
      { sku: "SCH-TUBE-28-AV", option1: "28-47/622", option2: "Schrader", stock: 30 },
    ],
  },
  {
    slug: "abus-steel-o-chain-4804k",
    name: "ABUS Steel-O-Chain 4804K",
    brand: "ABUS",
    category: "chain-locks",
    price: "34.95",
    description: { en: "Chain lock with a 4 mm hardened steel chain in a fabric sleeve, opened with a key." },
    images: placeholder,
    specs: { security: "Level 5" },
    variants: [
      { sku: "ABUS-4804K-75", option1: "75 cm", stock: 20 },
      { sku: "ABUS-4804K-110", option1: "110 cm", price: "39.95", stock: 12 },
    ],
  },
];
