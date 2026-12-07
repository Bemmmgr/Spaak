import type { CatalogProduct } from "../types";
import { placeholder } from "../images";

const images = placeholder("helmets-rainwear");

const helmets: CatalogProduct[] = [
  {
    slug: "abus-hyban-2-0",
    name: "ABUS Hyban 2.0",
    brand: "ABUS",
    category: "helmets",
    price: "79.95",
    description: {
      en: "City helmet with an integrated rear light and a hard ABS shell.",
      nl: "Stadshelm met geïntegreerd achterlicht en een harde ABS-schaal.",
    },
    images,
    specs: { use: "City" },
    variants: [
      { sku: "ABUS-HYBAN2-M-BLK", option1: "M", option2: "Black", stock: 7 },
      { sku: "ABUS-HYBAN2-L-BLK", option1: "L", option2: "Black", stock: 8 },
      { sku: "ABUS-HYBAN2-XL-BLK", option1: "XL", option2: "Black", stock: 3 },
    ],
  },
  {
    slug: "abus-pedelec-2-0",
    name: "ABUS Pedelec 2.0",
    brand: "ABUS",
    category: "helmets",
    price: "99.95",
    description: {
      en: "Helmet for e-bike riders with extra coverage at the back of the head and a rear light.",
      nl: "Helm voor e-bikers met extra bescherming aan de achterkant van het hoofd en een achterlicht.",
    },
    images,
    specs: { use: "E-bike" },
    variants: [
      { sku: "ABUS-PEDELEC2-M-BLK", option1: "M", option2: "Black", stock: 5 },
      { sku: "ABUS-PEDELEC2-L-BLK", option1: "L", option2: "Black", stock: 5 },
    ],
  },
  {
    slug: "lazer-cityzen-kineticore",
    name: "Lazer Cityzen KinetiCore",
    brand: "Lazer",
    category: "helmets",
    price: "89.95",
    description: {
      en: "Urban helmet with KinetiCore crumple zones and room for an LED light.",
      nl: "Stadshelm met KinetiCore-kreukelzones en ruimte voor een ledlampje.",
    },
    images,
    specs: { use: "City" },
    variants: [
      { sku: "LAZ-CITYZEN-S-BLK", option1: "S", option2: "Black", stock: 4 },
      { sku: "LAZ-CITYZEN-M-BLK", option1: "M", option2: "Black", stock: 6 },
      { sku: "LAZ-CITYZEN-L-BLK", option1: "L", option2: "Black", stock: 5 },
    ],
  },
];

const rainJackets: CatalogProduct[] = [
  {
    slug: "agu-original-essential-rain-jacket",
    name: "AGU Original Essential rain jacket",
    brand: "AGU",
    category: "rain-jackets",
    price: "64.95",
    description: {
      en: "Windproof, waterproof commuter jacket based on AGU's classic 1977 design, with a Poray membrane.",
      nl: "Wind- en waterdichte regenjas voor dagelijks gebruik, gebaseerd op het klassieke AGU-ontwerp uit 1977, met Poray-membraan.",
    },
    images,
    newArrival: true,
    specs: { waterproof: "Poray" },
    variants: [
      { sku: "AGU-ORIG-S-BLK", option1: "S", option2: "Black", stock: 6 },
      { sku: "AGU-ORIG-M-BLK", option1: "M", option2: "Black", stock: 9 },
      { sku: "AGU-ORIG-L-BLK", option1: "L", option2: "Black", stock: 9 },
      { sku: "AGU-ORIG-XL-BLK", option1: "XL", option2: "Black", stock: 5 },
      { sku: "AGU-ORIG-M-ARMY", option1: "M", option2: "Army Green", stock: 4 },
      { sku: "AGU-ORIG-L-ARMY", option1: "L", option2: "Army Green", stock: 4 },
    ],
  },
  {
    slug: "agu-go-essential-rain-jacket",
    name: "AGU GO Essential rain jacket",
    brand: "AGU",
    category: "rain-jackets",
    price: "49.95",
    description: {
      en: "Light, fully waterproof unisex jacket with reflective details that packs small.",
      nl: "Lichte, volledig waterdichte unisex jas met reflecterende details die klein op te bergen is.",
    },
    images,
    specs: { waterproof: "Poray" },
    variants: [
      { sku: "AGU-GO-S-GRN", option1: "S", option2: "Green", stock: 5 },
      { sku: "AGU-GO-M-GRN", option1: "M", option2: "Green", stock: 7 },
      { sku: "AGU-GO-L-GRN", option1: "L", option2: "Green", stock: 6 },
      { sku: "AGU-GO-M-BLK", option1: "M", option2: "Black", stock: 8 },
      { sku: "AGU-GO-L-BLK", option1: "L", option2: "Black", stock: 7 },
    ],
  },
];

export const helmetsRainwear = [...helmets, ...rainJackets];
