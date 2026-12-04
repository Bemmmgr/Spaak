import type { CatalogProduct } from "../types";
import { placeholder } from "../images";

const images = placeholder("pumps-tools");

const pumps: CatalogProduct[] = [
  {
    slug: "topeak-joeblow-sport-iii",
    name: "Topeak JoeBlow Sport III",
    brand: "Topeak",
    category: "pumps",
    price: "44.95",
    description: {
      en: "Floor pump with a large gauge and a head that fits Dunlop, Presta and Schrader valves.",
      nl: "Vloerpomp met grote drukmeter en een kop die past op Hollands, Frans en auto-ventiel.",
    },
    images,
    specs: { pumpType: "Floor", valveFit: ["Dunlop", "Presta", "Schrader"] },
    variants: [{ sku: "TOP-JBSPORT3", stock: 12 }],
  },
  {
    slug: "sks-rennkompressor",
    name: "SKS Rennkompressor",
    brand: "SKS",
    category: "pumps",
    price: "69.95",
    description: {
      en: "Classic steel floor pump built to last for decades, with replaceable parts.",
      nl: "Klassieke stalen vloerpomp die tientallen jaren meegaat, met vervangbare onderdelen.",
    },
    images,
    specs: { pumpType: "Floor", valveFit: ["Dunlop", "Presta", "Schrader"] },
    variants: [{ sku: "SKS-RENNKOMP", stock: 5 }],
  },
  {
    slug: "lezyne-pocket-drive",
    name: "Lezyne Pocket Drive",
    brand: "Lezyne",
    category: "pumps",
    price: "24.95",
    description: {
      en: "Small aluminium hand pump to carry on every ride.",
      nl: "Kleine aluminium handpomp om bij elke rit mee te nemen.",
    },
    images,
    specs: { pumpType: "Mini", valveFit: ["Presta", "Schrader"] },
    variants: [{ sku: "LEZ-POCKETDRIVE", stock: 15 }],
  },
];

const tools: CatalogProduct[] = [
  {
    slug: "topeak-mini-20-pro",
    name: "Topeak Mini 20 Pro",
    brand: "Topeak",
    category: "tools",
    price: "39.95",
    description: {
      en: "Multi-tool with 20 functions, including hex keys, a chain tool and spoke wrenches.",
      nl: "Multitool met 20 functies, waaronder inbussleutels, een kettingpons en spaaksleutels.",
    },
    images,
    variants: [{ sku: "TOP-MINI20PRO", stock: 9 }],
  },
  {
    slug: "topeak-hexus-x",
    name: "Topeak Hexus X",
    brand: "Topeak",
    category: "tools",
    price: "29.95",
    description: {
      en: "Compact multi-tool with tyre levers built into the body.",
      nl: "Compacte multitool met bandenlichters in de behuizing.",
    },
    images,
    variants: [{ sku: "TOP-HEXUSX", stock: 11 }],
  },
  {
    slug: "park-tool-tl-1-2",
    name: "Park Tool TL-1.2 tyre levers",
    brand: "Park Tool",
    category: "tools",
    price: "5.95",
    description: {
      en: "Set of two strong nylon tyre levers that hook onto the spokes.",
      nl: "Set van twee sterke nylon bandenlichters die je aan de spaken haakt.",
    },
    images,
    variants: [{ sku: "PARK-TL12", stock: 40 }],
  },
];

export const pumpsTools = [...pumps, ...tools];
