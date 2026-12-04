import type { CatalogProduct } from "../types";
import { placeholder } from "../images";

const images = placeholder("mudguards-stands");

const mudguards: CatalogProduct[] = [
  {
    slug: "sks-bluemels",
    name: "SKS Bluemels mudguard set",
    brand: "SKS",
    category: "mudguards",
    price: "34.95",
    description: {
      en: "Front and rear mudguards with steel stays and safety release tips.",
      nl: "Voor- en achterspatbord met stalen stangen en veiligheidsclips.",
    },
    images,
    variants: [
      { sku: "SKS-BLUEMELS-28-BLK", option1: "28 inch", option2: "Black", stock: 9 },
      { sku: "SKS-BLUEMELS-28-SLV", option1: "28 inch", option2: "Silver", stock: 5 },
    ],
  },
  {
    slug: "sks-longboard",
    name: "SKS Longboard mudguard set",
    brand: "SKS",
    category: "mudguards",
    price: "44.95",
    description: {
      en: "Extra-long mudguards that also keep the feet of the rider behind you dry.",
      nl: "Extra lange spatborden die ook de voeten van wie achter je rijdt droog houden.",
    },
    images,
    variants: [{ sku: "SKS-LONGBOARD-28-BLK", option1: "28 inch", option2: "Black", stock: 6 }],
  },
];

const kickstands: CatalogProduct[] = [
  {
    slug: "ursus-mooi-rear",
    name: "Ursus Mooi rear kickstand",
    brand: "Ursus",
    category: "kickstands",
    price: "16.95",
    description: {
      en: "Adjustable aluminium kickstand for the rear fork, rated for 25 kg.",
      nl: "Verstelbare aluminium achtervorkstandaard, belastbaar tot 25 kg.",
    },
    images,
    specs: { position: "Rear", maxLoad: "25 kg" },
    variants: [{ sku: "URS-MOOI-R40", option1: "26-28 inch", stock: 18 }],
  },
  {
    slug: "ursus-jumbo-28",
    name: "Ursus Jumbo double kickstand",
    brand: "Ursus",
    category: "kickstands",
    price: "42.95",
    description: {
      en: "Two-legged centre stand that keeps bikes with a child seat or crate upright and steady.",
      nl: "Tweebenige middenstandaard die fietsen met kinderzitje of krat recht en stabiel houdt.",
    },
    images,
    specs: { position: "Centre" },
    variants: [{ sku: "URS-JUMBO-28", option1: "28 inch", stock: 7 }],
  },
  {
    slug: "pletscher-comp",
    name: "Pletscher Comp",
    brand: "Pletscher",
    category: "kickstands",
    price: "24.95",
    description: {
      en: "Stable rear-fork kickstand for city and trekking bikes with loaded panniers.",
      nl: "Stabiele achtervorkstandaard voor stads- en trekkingfietsen met beladen fietstassen.",
    },
    images,
    specs: { position: "Rear" },
    variants: [{ sku: "PLE-COMP-28", option1: "28 inch", stock: 10 }],
  },
];

export const mudguardsStands = [...mudguards, ...kickstands];
