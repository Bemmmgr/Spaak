import type { CatalogProduct } from "../types";
import { placeholder } from "../images";

const images = placeholder("child-seats");

const rearSeats: CatalogProduct[] = [
  {
    slug: "qibbel-air-rear",
    name: "Qibbel Air rear child seat",
    brand: "Qibbel",
    category: "rear-child-seats",
    price: "89.95",
    description: {
      en: "At 2.5 kg one of the lightest rear seats, with a five-point harness and a soft seat cushion.",
      nl: "Met 2,5 kg een van de lichtste achterzitjes, met vijfpuntsgordel en zacht zitkussen.",
    },
    images,
    isFeatured: true,
    specs: { mount: "Carrier", harness: "Five-point", maxWeight: "22 kg" },
    variants: [
      { sku: "QIB-AIR-R-BLK", option1: "Midnight Black", stock: 9 },
      { sku: "QIB-AIR-R-GRN", option1: "Magic Green", stock: 6 },
      { sku: "QIB-AIR-R-BLU", option1: "Denim Blue", stock: 5 },
    ],
  },
  {
    slug: "urban-iki-rear",
    name: "Urban Iki rear child seat",
    brand: "Urban Iki",
    category: "rear-child-seats",
    price: "74.95",
    description: {
      en: "Rear seat for children from 9 months to 6 years, with a five-point harness and a removable cushion.",
      nl: "Achterzitje voor kinderen van 9 maanden tot 6 jaar, met vijfpuntsgordel en afneembaar kussen.",
    },
    images,
    specs: { mount: "Carrier", harness: "Five-point", maxWeight: "25 kg" },
    variants: [{ sku: "UIK-REAR-BINCHO", option1: "Bincho Black", stock: 8 }],
  },
  {
    slug: "bobike-exclusive-evolve-maxi",
    name: "Bobike Exclusive Evolve Maxi",
    brand: "Bobike",
    category: "rear-child-seats",
    price: "144.95",
    description: {
      en: "Premium rear seat with an extra-high backrest and built-in head support, adjustable without tools.",
      nl: "Luxe achterzitje met extra hoge rugleuning en ingebouwde hoofdsteun, zonder gereedschap verstelbaar.",
    },
    images,
    specs: { mount: "Carrier", harness: "Five-point", maxWeight: "22 kg" },
    variants: [{ sku: "BOB-EXEVO-MAXI-BLK", option1: "Black", stock: 4 }],
  },
  {
    slug: "bobike-go-maxi",
    name: "Bobike Go Maxi",
    brand: "Bobike",
    category: "rear-child-seats",
    price: "66.95",
    description: {
      en: "Affordable rear seat with a reinforced double-walled shell around the child's head.",
      nl: "Betaalbaar achterzitje met een verstevigde dubbelwandige kuip rond het hoofd van je kind.",
    },
    images,
    specs: { mount: "Carrier", harness: "Three-point", maxWeight: "22 kg" },
    variants: [{ sku: "BOB-GO-MAXI-BLK", option1: "Black", stock: 10 }],
  },
  {
    slug: "thule-yepp-2-maxi",
    name: "Thule Yepp 2 Maxi",
    brand: "Thule",
    category: "rear-child-seats",
    price: "139.95",
    description: {
      en: "Rear seat with a five-point harness and soft, water-repellent padding that is easy to wipe clean.",
      nl: "Achterzitje met vijfpuntsgordel en zachte, waterafstotende bekleding die makkelijk schoon te vegen is.",
    },
    images,
    specs: { mount: "Carrier", harness: "Five-point", maxWeight: "22 kg" },
    variants: [{ sku: "THU-YEPP2-MAXI-BLK", option1: "Black", stock: 5 }],
  },
];

const frontSeats: CatalogProduct[] = [
  {
    slug: "qibbel-air-front",
    name: "Qibbel Air front child seat",
    brand: "Qibbel",
    category: "front-child-seats",
    price: "89.95",
    description: {
      en: "Light, comfortable front seat for children from about 9 months to 3 years, up to 15 kg.",
      nl: "Licht en comfortabel voorzitje voor kinderen van ongeveer 9 maanden tot 3 jaar, tot 15 kg.",
    },
    images,
    specs: { mount: "Handlebar stem", harness: "Five-point", maxWeight: "15 kg" },
    variants: [
      { sku: "QIB-AIR-F-GRN", option1: "Green", stock: 6 },
      { sku: "QIB-AIR-F-BLU", option1: "Blue", stock: 5 },
    ],
  },
  {
    slug: "urban-iki-front",
    name: "Urban Iki front child seat",
    brand: "Urban Iki",
    category: "front-child-seats",
    price: "59.95",
    description: {
      en: "Front seat that fits most handlebar stems in minutes; the harness opens with one hand.",
      nl: "Voorzitje dat binnen enkele minuten op de meeste stuurpennen past; de gordel open je met één hand.",
    },
    images,
    specs: { mount: "Handlebar stem", harness: "Five-point", maxWeight: "15 kg" },
    variants: [{ sku: "UIK-FRONT-BINCHO", option1: "Bincho Black", stock: 9 }],
  },
  {
    slug: "bobike-one-mini",
    name: "Bobike ONE Mini",
    brand: "Bobike",
    category: "front-child-seats",
    price: "79.95",
    description: {
      en: "Compact front seat that puts your child between your arms, where you can see them.",
      nl: "Compact voorzitje dat je kind tussen je armen zet, waar je het kunt zien.",
    },
    images,
    specs: { mount: "Handlebar stem", maxWeight: "15 kg" },
    variants: [{ sku: "BOB-ONE-MINI-BLK", option1: "Black", stock: 6 }],
  },
  {
    slug: "thule-yepp-2-mini",
    name: "Thule Yepp 2 Mini",
    brand: "Thule",
    category: "front-child-seats",
    price: "99.95",
    description: {
      en: "Front seat with soft padding and a five-point harness, mounted on the handlebar stem.",
      nl: "Voorzitje met zachte bekleding en vijfpuntsgordel, gemonteerd op de stuurpen.",
    },
    images,
    specs: { mount: "Handlebar stem", harness: "Five-point", maxWeight: "15 kg" },
    variants: [{ sku: "THU-YEPP2-MINI-BLK", option1: "Black", stock: 4 }],
  },
];

export const childSeats = [...rearSeats, ...frontSeats];
