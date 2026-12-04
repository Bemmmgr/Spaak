import { optionName } from "@/lib/catalog";

// Display names for catalogue vocabulary. Data and URLs keep the English
// values (?colour=Black), and only what the shopper reads is translated.
// English names come from the data itself.

const NL = {
  categories: {
    parts: "Onderdelen",
    saddles: "Zadels",
    grips: "Handvatten",
    pedals: "Pedalen",
    chains: "Kettingen",
    "brake-pads": "Remblokken",
    lights: "Verlichting",
    "front-lights": "Koplampen",
    "rear-lights": "Achterlichten",
    "light-sets": "Verlichtingssets",
    locks: "Sloten",
    "frame-locks": "Ringsloten",
    "chain-locks": "Kettingsloten",
    "folding-locks": "Vouwsloten",
    "cable-locks": "Kabelsloten",
    "tyres-tubes": "Banden",
    tyres: "Buitenbanden",
    "inner-tubes": "Binnenbanden",
    "bags-baskets": "Tassen & manden",
    panniers: "Fietstassen",
    baskets: "Fietsmanden",
    carriers: "Dragers",
    "child-seats": "Kinderzitjes",
    "rear-child-seats": "Achterzitjes",
    "front-child-seats": "Voorzitjes",
    "pumps-tools": "Pompen & gereedschap",
    pumps: "Fietspompen",
    tools: "Gereedschap",
    "mudguards-stands": "Spatborden & standaards",
    mudguards: "Spatborden",
    kickstands: "Standaards",
    "bells-mirrors": "Bellen & spiegels",
    bells: "Fietsbellen",
    mirrors: "Spiegels",
    "helmets-rainwear": "Helmen & regenkleding",
    helmets: "Helmen",
    "rain-jackets": "Regenjassen",
  } as Record<string, string>,
  attributes: {
    size: "Maat",
    colour: "Kleur",
    valve: "Ventiel",
    length: "Lengte",
    wheelSize: "Wielmaat",
    side: "Kant",
    speed: "Versnellingen",
    power: "Voeding",
    lux: "Lichtsterkte (lux)",
    mount: "Bevestiging",
    position: "Positie",
    art: "ART-keurmerk",
    abusLevel: "ABUS-beveiligingsniveau",
    plugIn: "Geschikt voor insteekketting",
    puncture: "Lekbescherming",
    eBike: "Geschikt voor e-bikes",
    type: "Type",
    volume: "Inhoud",
    waterproof: "Weerbestendigheid",
    material: "Materiaal",
    maxLoad: "Maximale belasting",
    harness: "Gordel",
    maxWeight: "Maximaal gewicht kind",
    pumpType: "Soort pomp",
    valveFit: "Ventielen",
    pedalType: "Soort pedaal",
    brakeType: "Soort rem",
    use: "Gebruik",
  } as Record<string, string>,
  values: {
    // specs
    Athletic: "Sportief",
    Battery: "Batterij",
    "Battery (AAA)": "Batterij (AAA)",
    "Battery (USB)": "Accu (USB)",
    Carrier: "Bagagedrager",
    Centre: "Midden",
    City: "Stad",
    Disc: "Schijfrem",
    Double: "Dubbel",
    Dunlop: "Hollands (Dunlop)",
    Presta: "Frans (Presta)",
    Schrader: "Auto (Schrader)",
    "Five-point": "Vijfpunts",
    "Three-point": "Driepunts",
    Fixed: "Vast",
    Flat: "Plat",
    Floor: "Vloerpomp",
    Mini: "Minipomp",
    Fork: "Voorvork",
    Front: "Voor",
    Rear: "Achter",
    Handlebar: "Stuur",
    "Handlebar stem": "Stuurpen",
    "Hydraulic rim": "Hydraulische velgrem",
    Rim: "Velgrem",
    Leather: "Leer",
    "Lock-on": "Lock-on (schroefklem)",
    "Push-on": "Schuifhandvat",
    Moderate: "Licht voorovergebogen",
    Relaxed: "Rechtop",
    Mudguard: "Spatbord",
    "Seat post": "Zadelpen",
    Pair: "Set",
    Single: "Enkel",
    "Splash-proof": "Spatwaterdicht",
    "Water-repellent": "Waterafstotend",
    Waterproof: "Waterdicht",
    Steel: "Staal",
    Synthetic: "Kunststof",
    "Synthetic rattan": "Kunststof rotan",
    "Up to 25 km/h": "Tot 25 km/h",
    "Up to 50 km/h": "Tot 50 km/h",
    Yes: "Ja",
    // variant options
    "1-speed": "1 versnelling",
    "6/7/8-speed": "6/7/8 versnellingen",
    "9-speed": "9 versnellingen",
    "11-speed": "11 versnellingen",
    Black: "Zwart",
    "Black-Reflex": "Zwart-reflex",
    "Grey-Reflex": "Grijs-reflex",
    "Black/Grey": "Zwart/grijs",
    Blue: "Blauw",
    "Dark Blue": "Donkerblauw",
    Brass: "Messing",
    Brown: "Bruin",
    Green: "Groen",
    "Army Green": "Legergroen",
    Natural: "Naturel",
    Seagrass: "Zeegras",
    Silver: "Zilver",
    Left: "Links",
    Right: "Rechts",
    "Left or right": "Links of rechts",
  } as Record<string, string>,
};

export function categoryName(slug: string, englishName: string, locale: string) {
  return locale === "nl" ? (NL.categories[slug] ?? englishName) : englishName;
}

/** Name of a variant option or spec key, such as "Wheel size" / "Wielmaat". */
export function attributeName(key: string, locale: string) {
  return locale === "nl" ? (NL.attributes[key] ?? optionName(key)) : optionName(key);
}

/** A spec or option value for display; sizes and model-specific colour names stay as they are. */
export function attributeValue(value: string, locale: string) {
  return locale === "nl" ? (NL.values[value] ?? value) : value;
}

/** "47-622 / Black-Reflex" with each option value in the site language */
export function variantLabelFor(label: string, locale: string) {
  return label
    .split(" / ")
    .map((part) => attributeValue(part, locale))
    .join(" / ");
}
