import type { CatalogProduct } from "../types";
import { placeholder } from "../images";

const images = placeholder("tyres-tubes");

// Tyre sizes are ETRTO (width-rim diameter in mm); 622 is a 28 inch wheel.

const tyres: CatalogProduct[] = [
  {
    slug: "schwalbe-marathon-plus",
    name: "Schwalbe Marathon Plus",
    brand: "Schwalbe",
    category: "tyres",
    price: "39.95",
    description: {
      en: "Puncture-protected touring and city tyre with a thick SmartGuard layer and a reflective sidewall stripe.",
      nl: "Lekbestendige toer- en stadsband met een dikke SmartGuard-laag en een reflecterende streep op de wang.",
    },
    images,
    isFeatured: true,
    banner: "/images/banners/city-riders.jpg",
    specs: { wheelSize: "28 inch", puncture: "SmartGuard" },
    variants: [
      { sku: "SCH-MPLUS-37622-BR", option1: "37-622", option2: "Black-Reflex", stock: 25 },
      { sku: "SCH-MPLUS-40622-BR", option1: "40-622", option2: "Black-Reflex", stock: 18 },
      { sku: "SCH-MPLUS-47622-BR", option1: "47-622", option2: "Black-Reflex", price: "42.95", stock: 6 },
    ],
  },
  {
    slug: "schwalbe-marathon",
    name: "Schwalbe Marathon",
    brand: "Schwalbe",
    category: "tyres",
    price: "29.95",
    description: {
      en: "Durable all-round touring tyre with GreenGuard puncture protection.",
      nl: "Duurzame allround toerband met GreenGuard-lekbescherming.",
    },
    images,
    specs: { wheelSize: "28 inch", puncture: "GreenGuard" },
    variants: [
      { sku: "SCH-MARA-37622-BR", option1: "37-622", option2: "Black-Reflex", stock: 22 },
      { sku: "SCH-MARA-40622-BR", option1: "40-622", option2: "Black-Reflex", stock: 15 },
      { sku: "SCH-MARA-47622-BR", option1: "47-622", option2: "Black-Reflex", stock: 10 },
    ],
  },
  {
    slug: "schwalbe-big-apple",
    name: "Schwalbe Big Apple",
    brand: "Schwalbe",
    category: "tyres",
    price: "34.95",
    description: {
      en: "Wide balloon tyre that smooths out cobbles and bumps at low pressure.",
      nl: "Brede ballonband die kinderkopjes en hobbels bij lage bandenspanning gladstrijkt.",
    },
    images,
    specs: { wheelSize: "28 inch", puncture: "RaceGuard" },
    variants: [
      { sku: "SCH-BIGAPPLE-50622-BR", option1: "50-622", option2: "Black-Reflex", stock: 9 },
      { sku: "SCH-BIGAPPLE-55622-BR", option1: "55-622", option2: "Black-Reflex", price: "36.95", stock: 5 },
    ],
  },
  {
    slug: "schwalbe-energizer-plus-tour",
    name: "Schwalbe Energizer Plus Tour",
    brand: "Schwalbe",
    category: "tyres",
    price: "44.95",
    description: {
      en: "Touring tyre developed for e-bikes, with low rolling resistance and strong puncture protection.",
      nl: "Toerband ontwikkeld voor e-bikes, met lage rolweerstand en sterke lekbescherming.",
    },
    images,
    specs: { wheelSize: "28 inch", puncture: "GreenGuard" },
    variants: [
      { sku: "SCH-ENPT-37622-BR", option1: "37-622", option2: "Black-Reflex", stock: 8 },
      { sku: "SCH-ENPT-40622-BR", option1: "40-622", option2: "Black-Reflex", stock: 8 },
      { sku: "SCH-ENPT-47622-BR", option1: "47-622", option2: "Black-Reflex", stock: 6 },
    ],
  },
  {
    slug: "continental-contact-plus-city",
    name: "Continental Contact Plus City",
    brand: "Continental",
    category: "tyres",
    price: "36.95",
    description: {
      en: "City and e-bike tyre with a SafetyPlus Breaker, ECE-R75 certified for speed pedelecs up to 50 km/h.",
      nl: "Stads- en e-bikeband met SafetyPlus Breaker, ECE-R75-gecertificeerd voor speedpedelecs tot 50 km/h.",
    },
    images,
    specs: { wheelSize: "28 inch", puncture: "SafetyPlus Breaker", eBike: "Up to 50 km/h" },
    variants: [
      { sku: "CON-CPC-37622-BR", option1: "37-622", option2: "Black-Reflex", stock: 14 },
      { sku: "CON-CPC-42622-BR", option1: "42-622", option2: "Black-Reflex", stock: 12 },
      { sku: "CON-CPC-47622-BR", option1: "47-622", option2: "Black-Reflex", price: "38.95", stock: 9 },
    ],
  },
  {
    slug: "continental-contact-city",
    name: "Continental Contact City",
    brand: "Continental",
    category: "tyres",
    price: "24.95",
    description: {
      en: "Reliable city tyre on a smaller budget, suitable for e-bikes up to 25 km/h.",
      nl: "Betrouwbare stadsband voor een kleiner budget, geschikt voor e-bikes tot 25 km/h.",
    },
    images,
    specs: { wheelSize: "28 inch", puncture: "SafetySystem Breaker", eBike: "Up to 25 km/h" },
    variants: [
      { sku: "CON-CC-37622-BR", option1: "37-622", option2: "Black-Reflex", stock: 20 },
      { sku: "CON-CC-42622-BR", option1: "42-622", option2: "Black-Reflex", stock: 13 },
    ],
  },
  {
    slug: "continental-ride-city",
    name: "Continental Ride City",
    brand: "Continental",
    category: "tyres",
    price: "29.95",
    description: {
      en: "Robust city tyre with a wide contact patch for grip, available with a black or grey sidewall.",
      nl: "Robuuste stadsband met een breed contactvlak voor grip, met zwarte of grijze wang.",
    },
    images,
    specs: { wheelSize: "28 inch", puncture: "Breaker" },
    variants: [
      { sku: "CON-RC-47622-BR", option1: "47-622", option2: "Black-Reflex", stock: 11 },
      { sku: "CON-RC-47622-GR", option1: "47-622", option2: "Grey-Reflex", stock: 7 },
    ],
  },
  {
    slug: "vredestein-perfect-tour",
    name: "Vredestein Perfect Tour",
    brand: "Vredestein",
    category: "tyres",
    price: "32.95",
    description: {
      en: "Hard-wearing touring tyre with a 3 mm Superior Protection layer and a V-shaped tread for low rolling resistance.",
      nl: "Slijtvaste toerband met een Superior Protection-laag van 3 mm en een V-vormig profiel voor lage rolweerstand.",
    },
    images,
    specs: { wheelSize: "28 inch", puncture: "Superior Protection", eBike: "Up to 50 km/h" },
    variants: [
      { sku: "VRE-PT-37622-BR", option1: "37-622", option2: "Black-Reflex", stock: 16 },
      { sku: "VRE-PT-40622-BR", option1: "40-622", option2: "Black-Reflex", stock: 14 },
      { sku: "VRE-PT-47622-BR", option1: "47-622", option2: "Black-Reflex", stock: 10 },
      { sku: "VRE-PT-55622-BR", option1: "55-622", option2: "Black-Reflex", price: "36.95", stock: 4 },
    ],
  },
  {
    slug: "vredestein-dynamic-city",
    name: "Vredestein Dynamic City",
    brand: "Vredestein",
    category: "tyres",
    price: "27.95",
    description: {
      en: "Balloon tyre for everyday city riding, with a round profile that handles easily.",
      nl: "Ballonband voor dagelijks gebruik in de stad, met een rond profiel dat makkelijk stuurt.",
    },
    images,
    specs: { wheelSize: "28 inch" },
    variants: [
      { sku: "VRE-DC-47622-BR", option1: "47-622", option2: "Black-Reflex", stock: 12 },
      { sku: "VRE-DC-47622-BRN", option1: "47-622", option2: "Brown", stock: 6 },
    ],
  },
];

const innerTubes: CatalogProduct[] = [
  {
    slug: "schwalbe-inner-tube-28",
    name: "Schwalbe inner tube 28 inch",
    brand: "Schwalbe",
    category: "inner-tubes",
    price: "7.95",
    description: {
      en: "Butyl inner tube with a reinforced valve base; pick the tube that covers your tyre width.",
      nl: "Butyl binnenband met versterkte ventielvoet; kies de band die bij de breedte van je buitenband past.",
    },
    images,
    specs: { wheelSize: "28 inch" },
    variants: [
      { sku: "SCH-DV16", option1: "28-32 mm", option2: "Dunlop", stock: 25 },
      { sku: "SCH-DV17", option1: "28-47 mm", option2: "Dunlop", stock: 60 },
      { sku: "SCH-SV17", option1: "28-47 mm", option2: "Presta", stock: 35 },
      { sku: "SCH-AV17", option1: "28-47 mm", option2: "Schrader", stock: 30 },
      { sku: "SCH-DV19", option1: "40-60 mm", option2: "Dunlop", price: "8.95", stock: 18 },
    ],
  },
  {
    slug: "continental-tour-28",
    name: "Continental Tour 28",
    brand: "Continental",
    category: "inner-tubes",
    price: "6.95",
    description: {
      en: "Inner tube for most 28 inch city and touring tyres.",
      nl: "Binnenband voor de meeste 28 inch stads- en toerbanden.",
    },
    images,
    specs: { wheelSize: "28 inch" },
    variants: [
      { sku: "CON-TOUR28-D40", option1: "32-47 mm", option2: "Dunlop", stock: 40 },
      { sku: "CON-TOUR28-S42", option1: "32-47 mm", option2: "Presta", stock: 20 },
      { sku: "CON-TOUR28-A40", option1: "32-47 mm", option2: "Schrader", stock: 20 },
    ],
  },
  {
    slug: "continental-tour-28-hermetic-plus",
    name: "Continental Tour 28 Hermetic Plus",
    brand: "Continental",
    category: "inner-tubes",
    price: "11.95",
    description: {
      en: "Thicker inner tube that holds its pressure noticeably longer.",
      nl: "Dikkere binnenband die de luchtdruk merkbaar langer vasthoudt.",
    },
    images,
    specs: { wheelSize: "28 inch" },
    variants: [{ sku: "CON-TOUR28HP-D40", option1: "32-47 mm", option2: "Dunlop", stock: 15 }],
  },
  {
    slug: "continental-tour-26",
    name: "Continental Tour 26",
    brand: "Continental",
    category: "inner-tubes",
    price: "6.95",
    description: {
      en: "Inner tube for 26 inch wheels on older city bikes and mountain bikes.",
      nl: "Binnenband voor 26 inch wielen van oudere stadsfietsen en mountainbikes.",
    },
    images,
    specs: { wheelSize: "26 inch" },
    variants: [
      { sku: "CON-TOUR26-D40", option1: "44-62 mm", option2: "Dunlop", stock: 14 },
      { sku: "CON-TOUR26-A40", option1: "44-62 mm", option2: "Schrader", stock: 12 },
    ],
  },
];

export const tyresTubes = [...tyres, ...innerTubes];
