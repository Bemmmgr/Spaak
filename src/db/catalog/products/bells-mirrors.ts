import type { CatalogProduct } from "../types";
import { placeholder } from "../images";

const images = placeholder("bells-mirrors");

const bells: CatalogProduct[] = [
  {
    slug: "crane-e-ne",
    name: "Crane E-Ne bell",
    brand: "Crane",
    category: "bells",
    price: "17.95",
    description: {
      en: "Japanese brass bell with a clear, long ring.",
      nl: "Japanse koperen bel met een heldere, lang nagalmende klank.",
    },
    images,
    variants: [
      { sku: "CRA-ENE-BLK", option1: "Black", stock: 14 },
      { sku: "CRA-ENE-BRS", option1: "Brass", stock: 9 },
    ],
  },
  {
    slug: "knog-oi-classic",
    name: "Knog Oi Classic bell",
    brand: "Knog",
    category: "bells",
    price: "19.95",
    description: {
      en: "Slim ring-shaped bell that wraps around the handlebar and leaves room for lights and shifters.",
      nl: "Slanke ringvormige bel die om het stuur sluit en ruimte laat voor verlichting en versteller.",
    },
    images,
    variants: [
      { sku: "KNOG-OI-BLK", option1: "Black", stock: 16 },
      { sku: "KNOG-OI-SLV", option1: "Silver", stock: 10 },
    ],
  },
];

const mirrors: CatalogProduct[] = [
  {
    slug: "busch-mueller-cycle-star",
    name: "Busch+Müller Cycle Star mirror",
    brand: "Busch+Müller",
    category: "mirrors",
    price: "19.95",
    description: {
      en: "Handlebar-end mirror with a wide view, for the left or the right side.",
      nl: "Stuurspiegel voor het stuuruiteinde met een breed zicht, voor links of rechts.",
    },
    images,
    variants: [
      { sku: "BUM-CYCLESTAR-L", option1: "Left", stock: 8 },
      { sku: "BUM-CYCLESTAR-R", option1: "Right", stock: 5 },
    ],
  },
  {
    slug: "zefal-spy",
    name: "Zefal Spy mirror",
    brand: "Zefal",
    category: "mirrors",
    price: "12.95",
    description: {
      en: "Small adjustable mirror that fits on either side of the handlebar.",
      nl: "Kleine verstelbare spiegel die aan beide kanten van het stuur past.",
    },
    images,
    variants: [{ sku: "ZEF-SPY", option1: "Left or right", stock: 12 }],
  },
];

export const bellsMirrors = [...bells, ...mirrors];
