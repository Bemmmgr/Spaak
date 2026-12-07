import type { CatalogProduct } from "../types";
import { placeholder } from "../images";

const images = placeholder("bags-baskets");

const panniers: CatalogProduct[] = [
  {
    slug: "basil-mara-xl",
    name: "Basil Mara XL double bag",
    brand: "Basil",
    category: "panniers",
    price: "44.95",
    description: {
      en: "35-litre double pannier in water-repellent polyester with click buckles and reflective strips on every side.",
      nl: "Dubbele fietstas van 35 liter in waterafstotend polyester, met klikgespen en reflectiestrepen aan alle kanten.",
    },
    images,
    newArrival: true,
    specs: { volume: "35 L", type: "Double", waterproof: "Water-repellent" },
    variants: [
      { sku: "BAS-MARAXL-BLK", option1: "Black", stock: 30 },
      { sku: "BAS-MARAXL-NBL", option1: "Night Blue", stock: 14 },
    ],
  },
  {
    slug: "basil-mara-xxl",
    name: "Basil Mara XXL double bag",
    brand: "Basil",
    category: "panniers",
    price: "49.95",
    description: {
      en: "The larger Mara, with 47 litres for a full week of groceries.",
      nl: "De grotere Mara, met 47 liter voor de boodschappen van een hele week.",
    },
    images,
    specs: { volume: "47 L", type: "Double", waterproof: "Water-repellent" },
    variants: [{ sku: "BAS-MARAXXL-BLK", option1: "Black", stock: 16 }],
  },
  {
    slug: "basil-miles-double-bag",
    name: "Basil Miles double bag",
    brand: "Basil",
    category: "panniers",
    price: "87.95",
    description: {
      en: "Waterproof 34-litre double pannier in tarpaulin, for commuting and touring in any weather.",
      nl: "Waterdichte dubbele fietstas van 34 liter in dekzeil, voor woon-werkverkeer en tochten in elk weer.",
    },
    images,
    specs: { volume: "34 L", type: "Double", waterproof: "Waterproof" },
    variants: [{ sku: "BAS-MILES-DBL-BLK", option1: "Black", stock: 8 }],
  },
  {
    slug: "new-looxs-odense-double",
    name: "New Looxs Odense Double",
    brand: "New Looxs",
    category: "panniers",
    price: "64.95",
    description: {
      en: "Sturdy 39-litre double pannier in waterproof 500D polyester with a TPU coating, suitable for e-bikes.",
      nl: "Stevige dubbele fietstas van 39 liter in waterdicht 500D-polyester met TPU-coating, geschikt voor e-bikes.",
    },
    images,
    specs: { volume: "39 L", type: "Double", waterproof: "Waterproof" },
    variants: [
      { sku: "NLX-ODENSE-DBL-BLK", option1: "Black", stock: 12 },
      { sku: "NLX-ODENSE-DBL-GRN", option1: "Green", stock: 6 },
    ],
  },
  {
    slug: "new-looxs-odense-single",
    name: "New Looxs Odense Single",
    brand: "New Looxs",
    category: "panniers",
    price: "54.95",
    description: {
      en: "17.5-litre single bag whose hooks can be covered, so it doubles as a shoulder bag off the bike.",
      nl: "Enkele tas van 17,5 liter met afdekbare haken, zodat je hem naast de fiets als schoudertas gebruikt.",
    },
    images,
    specs: { volume: "17.5 L", type: "Single", waterproof: "Splash-proof" },
    variants: [
      { sku: "NLX-ODENSE-SGL-BLK", option1: "Black", stock: 10 },
      { sku: "NLX-ODENSE-SGL-DBL", option1: "Dark Blue", stock: 7 },
    ],
  },
  {
    slug: "new-looxs-cantos-double",
    name: "New Looxs Cantos Double",
    brand: "New Looxs",
    category: "panniers",
    price: "64.95",
    description: {
      en: "Water-repellent 36-litre double pannier with reflective details.",
      nl: "Waterafstotende dubbele fietstas van 36 liter met reflecterende details.",
    },
    images,
    specs: { volume: "36 L", type: "Double", waterproof: "Water-repellent" },
    variants: [
      { sku: "NLX-CANTOS-DBL-BLK", option1: "Black", stock: 9 },
      { sku: "NLX-CANTOS-DBL-GRN", option1: "Green", stock: 5 },
    ],
  },
  {
    slug: "ortlieb-back-roller-classic",
    name: "Ortlieb Back-Roller Classic",
    brand: "Ortlieb",
    category: "panniers",
    price: "159.95",
    description: {
      en: "Pair of fully waterproof roll-top touring panniers, 2 × 20 litres.",
      nl: "Set volledig waterdichte toertassen met rolsluiting, 2 × 20 liter.",
    },
    images,
    specs: { volume: "40 L", type: "Pair", waterproof: "Waterproof" },
    variants: [{ sku: "ORT-BRC-BLK", option1: "Black", stock: 6 }],
  },
];

const baskets: CatalogProduct[] = [
  {
    slug: "basil-bremen-rattan-look-kf",
    name: "Basil Bremen Rattan Look KF",
    brand: "Basil",
    category: "baskets",
    price: "59.95",
    description: {
      en: "Weatherproof front basket in synthetic rattan that clicks off the handlebar to take into the shop.",
      nl: "Weerbestendige voormand van kunststof rotan die je van het stuur klikt en mee de winkel in neemt.",
    },
    images,
    specs: { position: "Front", mount: "KLICKfix", material: "Synthetic rattan" },
    variants: [
      { sku: "BAS-BREMEN-RL-NAT", option1: "Natural", stock: 15 },
      { sku: "BAS-BREMEN-RL-SEA", option1: "Seagrass", stock: 9 },
      { sku: "BAS-BREMEN-RL-BRN", option1: "Brown", stock: 11 },
    ],
  },
  {
    slug: "basil-bremen-alu-kf",
    name: "Basil Bremen Alu KF",
    brand: "Basil",
    category: "baskets",
    price: "79.95",
    description: {
      en: "Light aluminium front basket with rounded lines, removable with the KLICKfix system.",
      nl: "Lichte aluminium voormand met ronde vormen, afneembaar met het KLICKfix-systeem.",
    },
    images,
    specs: { position: "Front", mount: "KLICKfix", material: "Aluminium" },
    variants: [{ sku: "BAS-BREMEN-ALU-BLK", option1: "Black", stock: 7 }],
  },
  {
    slug: "basil-cento",
    name: "Basil Cento",
    brand: "Basil",
    category: "baskets",
    price: "68.95",
    description: {
      en: "Weatherproof steel rear basket with its own carrier fixing.",
      nl: "Weerbestendige stalen achtermand met eigen dragerbevestiging.",
    },
    images,
    specs: { position: "Rear", mount: "Carrier", material: "Steel" },
    variants: [{ sku: "BAS-CENTO-BLK", option1: "Black", stock: 10 }],
  },
  {
    slug: "basil-cento-rattan-look",
    name: "Basil Cento Rattan Look",
    brand: "Basil",
    category: "baskets",
    price: "59.95",
    description: {
      en: "The Cento rear basket in weatherproof synthetic rattan.",
      nl: "De Cento-achtermand in weerbestendig kunststof rotan.",
    },
    images,
    specs: { position: "Rear", mount: "Carrier", material: "Synthetic rattan" },
    variants: [{ sku: "BAS-CENTO-RL-BRN", option1: "Brown", stock: 8 }],
  },
  {
    slug: "basil-cento-s-flower",
    name: "Basil Cento S Flower",
    brand: "Basil",
    category: "baskets",
    price: "35.95",
    description: {
      en: "Smaller fine-mesh steel basket with a flower pattern, just right for a school bag.",
      nl: "Kleinere fijnmazige stalen mand met bloemenpatroon, precies goed voor een schooltas.",
    },
    images,
    specs: { position: "Front", mount: "Fixed", material: "Steel" },
    variants: [
      { sku: "BAS-CENTOS-FLW-GRN", option1: "Green", stock: 12 },
      { sku: "BAS-CENTOS-FLW-BLK", option1: "Black", stock: 9 },
    ],
  },
];

const carriers: CatalogProduct[] = [
  {
    slug: "steco-transport-28",
    name: "Steco Transport rear carrier",
    brand: "Steco",
    category: "carriers",
    price: "32.95",
    description: {
      en: "Steel rear carrier for transport and touring bikes, rated for 25 kg.",
      nl: "Stalen achterdrager voor transport- en toerfietsen, belastbaar tot 25 kg.",
    },
    images,
    specs: { position: "Rear", maxLoad: "25 kg", material: "Steel" },
    variants: [{ sku: "STE-TRANS-28-MBLK", option1: "28 inch", stock: 14 }],
  },
  {
    slug: "steco-power-safety",
    name: "Steco Power Safety rear carrier",
    brand: "Steco",
    category: "carriers",
    price: "39.95",
    description: {
      en: "Heavy-duty steel carrier rated for 35 kg, strong enough for a child seat.",
      nl: "Zware stalen drager tot 35 kg, sterk genoeg voor een kinderzitje.",
    },
    images,
    specs: { position: "Rear", maxLoad: "35 kg", material: "Steel" },
    variants: [
      { sku: "STE-PWRSAFE-26", option1: "26 inch", stock: 6 },
      { sku: "STE-PWRSAFE-28", option1: "28 inch", stock: 11 },
    ],
  },
  {
    slug: "pletscher-athlete-easyfix",
    name: "Pletscher Athlete EasyFix",
    brand: "Pletscher",
    category: "carriers",
    price: "62.95",
    description: {
      en: "Die-cast aluminium rear carrier with a three-point EasyFix mount and a pump holder.",
      nl: "Achterdrager van gegoten aluminium met driepunts EasyFix-bevestiging en pomphouder.",
    },
    images,
    specs: { position: "Rear", maxLoad: "25 kg", material: "Aluminium" },
    variants: [
      { sku: "PLE-ATHLETE-26", option1: "26 inch", stock: 5 },
      { sku: "PLE-ATHLETE-28", option1: "28 inch", stock: 8 },
    ],
  },
  {
    slug: "steco-flow-front-carrier",
    name: "Steco Flow front carrier",
    brand: "Steco",
    category: "carriers",
    price: "29.95",
    description: {
      en: "Sleek matt black front carrier for crates and bags.",
      nl: "Strakke mat zwarte voordrager voor kratten en tassen.",
    },
    images,
    specs: { position: "Front", material: "Steel" },
    variants: [{ sku: "STE-FLOW-28-MBLK", option1: "28 inch", stock: 10 }],
  },
  {
    slug: "steco-comfort-front-rack",
    name: "Steco Comfort front rack",
    brand: "Steco",
    category: "carriers",
    price: "33.95",
    description: {
      en: "Front rack for city bikes, available for several wheel sizes.",
      nl: "Voordrager voor stadsfietsen, leverbaar voor verschillende wielmaten.",
    },
    images,
    specs: { position: "Front", material: "Steel" },
    variants: [
      { sku: "STE-COMFORT-24", option1: "24 inch", price: "29.95", stock: 4 },
      { sku: "STE-COMFORT-26", option1: "26 inch", stock: 6 },
      { sku: "STE-COMFORT-28", option1: "28 inch", stock: 12 },
    ],
  },
];

export const bagsBaskets = [...panniers, ...baskets, ...carriers];
