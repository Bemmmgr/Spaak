import type { CatalogCategory } from "./types";

// Two levels. Each subcategory says what the two variant options mean; a
// subcategory without options sells one variant per product.
export const categories: CatalogCategory[] = [
  {
    slug: "parts",
    name: "Parts",
    children: [
      { slug: "saddles", name: "Saddles" },
      { slug: "grips", name: "Grips", option1Label: "colour" },
      { slug: "pedals", name: "Pedals" },
      { slug: "chains", name: "Chains", option1Label: "speed" },
      { slug: "brake-pads", name: "Brake pads" },
    ],
  },
  {
    slug: "lights",
    name: "Lights",
    children: [
      { slug: "front-lights", name: "Front lights" },
      { slug: "rear-lights", name: "Rear lights" },
      { slug: "light-sets", name: "Light sets" },
    ],
  },
  {
    slug: "locks",
    name: "Locks",
    children: [
      { slug: "frame-locks", name: "Frame locks" },
      { slug: "chain-locks", name: "Chain locks", option1Label: "length" },
      { slug: "folding-locks", name: "Folding locks", option1Label: "length" },
      { slug: "cable-locks", name: "Cable locks", option1Label: "length" },
    ],
  },
  {
    slug: "tyres-tubes",
    name: "Tyres & tubes",
    children: [
      { slug: "tyres", name: "Tyres", option1Label: "size", option2Label: "colour" },
      { slug: "inner-tubes", name: "Inner tubes", option1Label: "size", option2Label: "valve" },
    ],
  },
  {
    slug: "bags-baskets",
    name: "Bags & baskets",
    children: [
      { slug: "panniers", name: "Panniers", option1Label: "colour" },
      { slug: "baskets", name: "Baskets", option1Label: "colour" },
      { slug: "rear-racks", name: "Rear racks", option1Label: "wheelSize" },
    ],
  },
  {
    slug: "child-seats",
    name: "Child seats",
    children: [
      { slug: "rear-child-seats", name: "Rear child seats", option1Label: "colour" },
      { slug: "front-child-seats", name: "Front child seats", option1Label: "colour" },
    ],
  },
  {
    slug: "pumps-tools",
    name: "Pumps & tools",
    children: [
      { slug: "pumps", name: "Pumps" },
      { slug: "tools", name: "Tools" },
    ],
  },
  {
    slug: "mudguards-stands",
    name: "Mudguards & stands",
    children: [
      { slug: "mudguards", name: "Mudguards", option1Label: "wheelSize", option2Label: "colour" },
      { slug: "kickstands", name: "Kickstands", option1Label: "wheelSize" },
    ],
  },
  {
    slug: "bells-mirrors",
    name: "Bells & mirrors",
    children: [
      { slug: "bells", name: "Bells", option1Label: "colour" },
      { slug: "mirrors", name: "Mirrors", option1Label: "side" },
    ],
  },
  {
    slug: "helmets-rainwear",
    name: "Helmets & rainwear",
    children: [
      { slug: "helmets", name: "Helmets", option1Label: "size", option2Label: "colour" },
      { slug: "rain-jackets", name: "Rain jackets", option1Label: "size", option2Label: "colour" },
    ],
  },
];
