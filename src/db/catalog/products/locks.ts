import type { CatalogProduct } from "../types";
import { placeholder } from "../images";

const images = placeholder("locks");

// "art" is the Dutch ART star rating where the lock has one; "abusLevel" is
// ABUS's own security scale out of 15.

const frameLocks: CatalogProduct[] = [
  {
    slug: "axa-defender",
    name: "AXA Defender",
    brand: "AXA",
    category: "frame-locks",
    price: "39.95",
    description: {
      en: "ART 2 frame lock with a child safety catch; takes AXA plug-in chains and cables.",
      nl: "Ringslot met ART 2-keurmerk en kinderbeveiliging; geschikt voor AXA-insteekkettingen en -kabels.",
    },
    images,
    newArrival: true,
    specs: { art: "ART 2", plugIn: "Yes" },
    variants: [{ sku: "AXA-DEFENDER-BLK", stock: 32 }],
  },
  {
    slug: "axa-solid-plus",
    name: "AXA Solid Plus",
    brand: "AXA",
    category: "frame-locks",
    price: "34.95",
    description: {
      en: "Popular ART 2 frame lock for city bikes, ready for an AXA plug-in chain.",
      nl: "Populair ringslot met ART 2-keurmerk voor stadsfietsen, voorbereid op een AXA-insteekketting.",
    },
    images,
    specs: { art: "ART 2", plugIn: "Yes" },
    variants: [{ sku: "AXA-SOLIDPLUS-BLK", stock: 40 }],
  },
  {
    slug: "axa-solid-xl",
    name: "AXA Solid XL",
    brand: "AXA",
    category: "frame-locks",
    price: "27.95",
    description: {
      en: "ART 2 frame lock with extra clearance for wide tyres.",
      nl: "Ringslot met ART 2-keurmerk en extra ruimte voor brede banden.",
    },
    images,
    specs: { art: "ART 2", plugIn: "Yes" },
    variants: [{ sku: "AXA-SOLIDXL-BLK", stock: 18 }],
  },
  {
    slug: "axa-atlas",
    name: "AXA Atlas",
    brand: "AXA",
    category: "frame-locks",
    price: "44.95",
    description: {
      en: "Sturdy ART 2 frame lock that also takes AXA plug-in chains.",
      nl: "Stevig ringslot met ART 2-keurmerk, ook te combineren met AXA-insteekkettingen.",
    },
    images,
    specs: { art: "ART 2", plugIn: "Yes" },
    variants: [{ sku: "AXA-ATLAS-BLK", stock: 12 }],
  },
  {
    slug: "axa-victory",
    name: "AXA Victory",
    brand: "AXA",
    category: "frame-locks",
    price: "24.95",
    description: {
      en: "Affordable frame lock that works with the AXA RLC and RLC Plus plug-in chains.",
      nl: "Betaalbaar ringslot dat werkt met de AXA RLC- en RLC Plus-insteekkettingen.",
    },
    images,
    specs: { plugIn: "Yes" },
    variants: [{ sku: "AXA-VICTORY-BLK", stock: 25 }],
  },
  {
    slug: "abus-pro-tectic-4960",
    name: "ABUS Pro Tectic 4960",
    brand: "ABUS",
    category: "frame-locks",
    price: "39.95",
    description: {
      en: "Frame lock with a hardened steel shackle and room for an ABUS plug-in chain.",
      nl: "Ringslot met beugel van gehard staal en ruimte voor een ABUS-insteekketting.",
    },
    images,
    specs: { plugIn: "Yes" },
    variants: [{ sku: "ABUS-4960-BLK", stock: 9 }],
  },
];

const chainLocks: CatalogProduct[] = [
  {
    slug: "axa-rlc-plus",
    name: "AXA RLC Plus plug-in chain",
    brand: "AXA",
    category: "chain-locks",
    price: "36.95",
    description: {
      en: "5.5 mm hardened chain in a polyester sleeve that plugs into an AXA frame lock, so one key locks both.",
      nl: "Geharde ketting van 5,5 mm in een polyester hoes die in een AXA-ringslot steekt, zodat één sleutel beide sloten bedient.",
    },
    images,
    specs: { plugIn: "Yes" },
    variants: [
      { sku: "AXA-RLCP-100", option1: "100 cm", stock: 20 },
      { sku: "AXA-RLCP-140", option1: "140 cm", price: "41.95", stock: 14 },
    ],
  },
  {
    slug: "axa-rlc",
    name: "AXA RLC plug-in chain",
    brand: "AXA",
    category: "chain-locks",
    price: "24.95",
    description: {
      en: "Basic plug-in chain for AXA frame locks, to fasten the bike to a rack or post.",
      nl: "Eenvoudige insteekketting voor AXA-ringsloten, om de fiets aan een rek of paal vast te zetten.",
    },
    images,
    specs: { plugIn: "Yes" },
    variants: [
      { sku: "AXA-RLC-100", option1: "100 cm", stock: 16 },
      { sku: "AXA-RLC-140", option1: "140 cm", price: "27.95", stock: 11 },
    ],
  },
  {
    slug: "kryptonite-evolution-integrated-chain",
    name: "Kryptonite Evolution Integrated Chain",
    brand: "Kryptonite",
    category: "chain-locks",
    price: "99.95",
    description: {
      en: "ART 3 chain lock with 10 mm hexagonal links, suited to e-bikes and cargo bikes.",
      nl: "Kettingslot met ART 3-keurmerk en zeshoekige schakels van 10 mm, geschikt voor e-bikes en bakfietsen.",
    },
    images,
    specs: { art: "ART 3" },
    variants: [
      { sku: "KRY-EVO-1090", option1: "90 cm", stock: 8 },
      { sku: "KRY-EVO-1016", option1: "160 cm", price: "129.95", stock: 5 },
    ],
  },
  {
    slug: "kryptonite-evolution-series-4-1090",
    name: "Kryptonite Evolution Series 4 1090",
    brand: "Kryptonite",
    category: "chain-locks",
    price: "59.95",
    description: {
      en: "Heavy chain with 10 mm links and an armoured lock body that resists drilling.",
      nl: "Zware ketting met schakels van 10 mm en een gepantserd slothuis dat bestand is tegen boren.",
    },
    images,
    variants: [{ sku: "KRY-EVOS4-1090", option1: "90 cm", stock: 6 }],
  },
  {
    slug: "abus-steel-o-chain-4804k",
    name: "ABUS Steel-O-Chain 4804K",
    brand: "ABUS",
    category: "chain-locks",
    price: "34.95",
    description: {
      en: "Chain lock with a 4 mm hardened steel chain in a fabric sleeve, opened with a key.",
      nl: "Kettingslot met een ketting van 4 mm gehard staal in een stoffen hoes, te openen met een sleutel.",
    },
    images,
    specs: { abusLevel: "5" },
    variants: [
      { sku: "ABUS-4804K-75", option1: "75 cm", stock: 20 },
      { sku: "ABUS-4804K-110", option1: "110 cm", price: "39.95", stock: 12 },
    ],
  },
];

const foldingLocks: CatalogProduct[] = [
  {
    slug: "abus-bordo-granit-6500k",
    name: "ABUS Bordo Granit 6500K",
    brand: "ABUS",
    category: "folding-locks",
    price: "139.95",
    description: {
      en: "ABUS's strongest folding lock: 5.5 mm hardened steel bars, level 15, holder included.",
      nl: "Het sterkste vouwslot van ABUS: staven van 5,5 mm gehard staal, niveau 15, inclusief houder.",
    },
    images,
    specs: { abusLevel: "15" },
    variants: [
      { sku: "ABUS-6500K-90", option1: "90 cm", stock: 7 },
      { sku: "ABUS-6500K-120", option1: "120 cm", price: "154.95", stock: 4 },
    ],
  },
  {
    slug: "abus-bordo-granit-6500ka",
    name: "ABUS Bordo Granit 6500KA",
    brand: "ABUS",
    category: "folding-locks",
    price: "179.95",
    description: {
      en: "The Bordo Granit with a 100 dB alarm that only sounds in full when it senses an attack.",
      nl: "De Bordo Granit met een alarm van 100 dB dat pas volledig afgaat bij een vermoedelijke aanval.",
    },
    images,
    specs: { abusLevel: "15" },
    variants: [{ sku: "ABUS-6500KA-90", option1: "90 cm", stock: 3 }],
  },
  {
    slug: "abus-bordo-6000",
    name: "ABUS Bordo 6000",
    brand: "ABUS",
    category: "folding-locks",
    price: "89.95",
    description: {
      en: "Compact folding lock that packs into a holder on the frame.",
      nl: "Compact vouwslot dat in een houder op het frame past.",
    },
    images,
    variants: [{ sku: "ABUS-6000-90", option1: "90 cm", stock: 10 }],
  },
  {
    slug: "kryptonite-evolution-790-folding-lock",
    name: "Kryptonite Evolution 790 Folding Lock",
    brand: "Kryptonite",
    category: "folding-locks",
    price: "129.95",
    description: {
      en: "ART 2 folding lock with 9 mm bars, light enough to carry every day.",
      nl: "Vouwslot met ART 2-keurmerk en staven van 9 mm, licht genoeg om elke dag mee te nemen.",
    },
    images,
    specs: { art: "ART 2" },
    variants: [{ sku: "KRY-EVO790", option1: "90 cm", stock: 6 }],
  },
];

const cableLocks: CatalogProduct[] = [
  {
    slug: "axa-rld-180",
    name: "AXA RLD plug-in cable",
    brand: "AXA",
    category: "cable-locks",
    price: "19.95",
    description: {
      en: "12 mm plug-in cable for AXA frame locks, long enough to reach round a lamp post.",
      nl: "Insteekkabel van 12 mm voor AXA-ringsloten, lang genoeg om een lantaarnpaal te omvatten.",
    },
    images,
    specs: { plugIn: "Yes" },
    variants: [{ sku: "AXA-RLD-180", option1: "180 cm", stock: 22 }],
  },
  {
    slug: "kryptonite-kryptoflex",
    name: "Kryptonite KryptoFlex looped cable",
    brand: "Kryptonite",
    category: "cable-locks",
    price: "17.95",
    description: {
      en: "Looped steel cable to secure wheels or a saddle alongside a U-lock or frame lock.",
      nl: "Stalen lusskabel om wielen of zadel extra te beveiligen naast een beugel- of ringslot.",
    },
    images,
    variants: [{ sku: "KRY-KFLEX-120", option1: "120 cm", stock: 15 }],
  },
  {
    slug: "abus-steel-o-flex-iven-8200",
    name: "ABUS Steel-O-Flex Iven 8200",
    brand: "ABUS",
    category: "cable-locks",
    price: "49.95",
    description: {
      en: "Armoured cable lock that is lighter than a chain but tougher than a plain cable.",
      nl: "Gepantserd kabelslot, lichter dan een ketting maar sterker dan een gewone kabel.",
    },
    images,
    variants: [
      { sku: "ABUS-8200-85", option1: "85 cm", stock: 9 },
      { sku: "ABUS-8200-110", option1: "110 cm", price: "54.95", stock: 7 },
    ],
  },
];

export const locks = [...frameLocks, ...chainLocks, ...foldingLocks, ...cableLocks];
