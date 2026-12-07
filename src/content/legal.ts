import { FREE_SHIPPING_MIN_PRICE, PAYMENT_WINDOW_MINUTES, RETURN_ADDRESS, SHIPPING_PRICE, WITHDRAWAL_DAYS } from "@/lib/constants";

/**
 * Text of the terms, privacy and returns pages. Spaak is a demo shop, so the
 * pages say so and leave out what only a real business has (KvK number,
 * registered address); everything else describes how this code behaves.
 */
export type LegalSection = { heading: string; body: string[] };
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] };
export type LegalPageKey = "terms" | "privacy" | "returns";

const euro = (amount: number, locale: "nl" | "en") =>
  new Intl.NumberFormat(locale === "nl" ? "nl-NL" : "en-IE", { style: "currency", currency: "EUR" }).format(amount);

export const LEGAL_UPDATED = "2026-12-07";

export function legalDoc(page: LegalPageKey, locale: "nl" | "en"): LegalDoc {
  const shipping = euro(SHIPPING_PRICE, locale);
  const freeFrom = euro(FREE_SHIPPING_MIN_PRICE, locale).replace(/[.,]00$/, "");

  const docs: Record<LegalPageKey, Record<"nl" | "en", LegalDoc>> = {
    terms: {
      nl: {
        title: "Algemene voorwaarden",
        intro:
          "Spaak is een demowinkel, gebouwd als portfolioproject. Er worden geen echte producten verkocht of verzonden en betalingen lopen via testomgevingen. Deze voorwaarden laten zien hoe een Nederlandse webwinkel ze zou opstellen.",
        sections: [
          {
            heading: "1. Wie we zijn",
            body: [
              "Spaak is geen bestaande onderneming. Daarom ontbreken hier een KvK-nummer, btw-nummer en vestigingsadres, die een echte webwinkel wel moet vermelden.",
            ],
          },
          {
            heading: "2. Prijzen en aanbod",
            body: [
              "Alle prijzen zijn in euro en inclusief btw (21%, of 9% waar dat geldt). Verzendkosten zie je in de winkelwagen voordat je bestelt.",
              "Bij een prijsverlaging is de doorgestreepte prijs de laagste prijs van de 30 dagen voor de verlaging. Kortingscodes gelden niet voor artikelen die al in de aanbieding zijn.",
            ],
          },
          {
            heading: "3. Bestellen en betalen",
            body: [
              "De overeenkomst komt tot stand zodra je de bestelling plaatst met de knop 'Bestellen en betalen'.",
              `Je betaalt met iDEAL | Wero, Klarna, creditcard of PayPal. Een onbetaalde bestelling houdt de artikelen ${PAYMENT_WINDOW_MINUTES} minuten voor je vast en vervalt daarna.`,
            ],
          },
          {
            heading: "4. Levering",
            body: [
              `Verzending kost ${shipping}; vanaf ${freeFrom} (na korting) is verzending gratis. Zodra je bestelling verzonden is, zie je de vervoerder en het trackingnummer bij je bestelling.`,
            ],
          },
          {
            heading: "5. Herroepingsrecht",
            body: [
              `Je mag een bestelling tot en met de ${WITHDRAWAL_DAYS}e dag na ontvangst zonder opgave van reden herroepen. Hoe dat werkt, staat op de pagina Retourneren.`,
            ],
          },
          {
            heading: "6. Garantie en klachten",
            body: [
              "Artikelen moeten doen wat je ervan mag verwachten (wettelijke garantie). Klopt er iets niet, neem dan contact op; we reageren binnen 14 dagen.",
              "Kom je er met ons niet uit, dan kun je je klacht voorleggen via het Europese ODR-platform of aan een geschillencommissie.",
            ],
          },
          { heading: "7. Toepasselijk recht", body: ["Op deze voorwaarden is Nederlands recht van toepassing."] },
        ],
      },
      en: {
        title: "Terms and conditions",
        intro:
          "Spaak is a demo shop built as a portfolio project. No real products are sold or shipped, and payments run in test environments. These terms show how a Dutch webshop would set them out.",
        sections: [
          {
            heading: "1. Who we are",
            body: [
              "Spaak is not an existing business, so there is no Chamber of Commerce (KvK) number, VAT number or registered address here, which a real webshop must show.",
            ],
          },
          {
            heading: "2. Prices and offers",
            body: [
              "All prices are in euros and include VAT (21%, or 9% where it applies). Shipping costs show in the cart before you order.",
              "For a reduced price, the crossed-out price is the lowest price in the 30 days before the reduction. Discount codes do not apply to items already on offer.",
            ],
          },
          {
            heading: "3. Ordering and payment",
            body: [
              "The contract is made when you place the order with the 'Place order and pay' button.",
              `You pay with iDEAL | Wero, Klarna, card or PayPal. An unpaid order holds its items for ${PAYMENT_WINDOW_MINUTES} minutes and then lapses.`,
            ],
          },
          {
            heading: "4. Delivery",
            body: [
              `Shipping costs ${shipping} and is free from ${freeFrom} (after discounts). Once your order ships, the carrier and tracking number appear on your order.`,
            ],
          },
          {
            heading: "5. Right of withdrawal",
            body: [
              `You may withdraw from an order without giving a reason up to and including the ${WITHDRAWAL_DAYS}th day after receiving it. The Returns page explains how.`,
            ],
          },
          {
            heading: "6. Guarantee and complaints",
            body: [
              "Items must do what you may reasonably expect of them (legal guarantee). If something is wrong, contact us; we reply within 14 days.",
              "If we cannot resolve it together, you can take your complaint to the European ODR platform or a disputes committee.",
            ],
          },
          { heading: "7. Governing law", body: ["Dutch law applies to these terms."] },
        ],
      },
    },
    privacy: {
      nl: {
        title: "Privacyverklaring",
        intro:
          "Spaak is een demowinkel. Gebruik geen echte gegevens: alle accounts, adressen en bestellingen worden elke paar dagen gewist wanneer de demo wordt teruggezet.",
        sections: [
          {
            heading: "Welke gegevens",
            body: [
              "Als je een account maakt: naam, e-mailadres en een versleuteld wachtwoord. Bij een bestelling: bezorgadres, de bestelde artikelen en de betaalstatus. Bij een beoordeling: je sterren en tekst.",
              "Kaart- en bankgegevens komen niet bij ons binnen; die verwerken Stripe en PayPal.",
            ],
          },
          {
            heading: "Waarvoor",
            body: ["Om je bestelling af te handelen, je account te laten werken en een herroeping of terugbetaling te verwerken. We gebruiken je gegevens niet voor reclame en verkopen ze niet."],
          },
          {
            heading: "Cookies",
            body: [
              "Alleen functionele cookies: je inlogsessie, je winkelwagen en je taalkeuze. Er zijn geen analyse- of advertentiecookies, dus er is ook geen cookiemelding nodig.",
            ],
          },
          {
            heading: "Wie helpt ons",
            body: ["Vercel (hosting), Neon (database), Stripe en PayPal (betalingen), Resend (e-mail) en UploadThing (productafbeeldingen in het beheer)."],
          },
          {
            heading: "Hoe lang",
            body: ["In deze demo tot de volgende reset, hooguit een paar dagen. Een echte webwinkel moet bestelgegevens zeven jaar bewaren voor de belastingadministratie."],
          },
          {
            heading: "Jouw rechten",
            body: ["Je mag je gegevens inzien, laten verbeteren of laten verwijderen. Je naam en adressen pas je zelf aan onder je account."],
          },
        ],
      },
      en: {
        title: "Privacy statement",
        intro:
          "Spaak is a demo shop. Do not use real details: every account, address and order is wiped each time the demo resets, every few days.",
        sections: [
          {
            heading: "What we collect",
            body: [
              "When you create an account: name, email address and a hashed password. When you order: delivery address, the items ordered and the payment status. When you review: your stars and text.",
              "Card and bank details never reach us; Stripe and PayPal handle them.",
            ],
          },
          {
            heading: "What for",
            body: ["To handle your order, run your account and process a withdrawal or refund. We do not use your details for advertising and do not sell them."],
          },
          {
            heading: "Cookies",
            body: ["Only functional cookies: your sign-in session, your cart and your language. There are no analytics or advertising cookies, so no cookie banner is needed."],
          },
          {
            heading: "Who helps us",
            body: ["Vercel (hosting), Neon (database), Stripe and PayPal (payments), Resend (email) and UploadThing (product images in the admin)."],
          },
          {
            heading: "How long",
            body: ["In this demo until the next reset, a few days at most. A real webshop must keep order records for seven years for the tax authorities."],
          },
          {
            heading: "Your rights",
            body: ["You may see, correct or delete your details. You can change your name and addresses yourself in your account."],
          },
        ],
      },
    },
    returns: {
      nl: {
        title: "Retourneren",
        intro: `Niet tevreden? Je hebt ${WITHDRAWAL_DAYS} dagen bedenktijd vanaf de dag dat je je bestelling ontvangt. Een reden geven hoeft niet.`,
        sections: [
          {
            heading: "1. Meld je retour aan",
            body: ["Gebruik de knop 'Hier de overeenkomst herroepen' onderaan elke pagina of bij je bestelling. Een account is niet nodig: je bestelnummer en e-mailadres zijn genoeg. Je krijgt direct een bevestiging per e-mail."],
          },
          {
            heading: "2. Stuur de artikelen terug",
            body: [`Stuur de artikelen binnen ${WITHDRAWAL_DAYS} dagen na je melding terug naar: ${RETURN_ADDRESS}. De retourkosten zijn voor jou.`],
          },
          {
            heading: "3. Terugbetaling",
            body: [
              "We betalen het aankoopbedrag terug, inclusief de oorspronkelijke verzendkosten bij een volledige retour, binnen 14 dagen na je melding, via de betaalmethode waarmee je betaalde. We mogen wachten tot we de artikelen terug hebben.",
              "Herroep je voordat we verzonden hebben, dan annuleren we de bestelling en betalen we meteen terug.",
            ],
          },
        ],
      },
      en: {
        title: "Returns",
        intro: `Not happy? You have ${WITHDRAWAL_DAYS} days to change your mind from the day you receive your order. You do not have to give a reason.`,
        sections: [
          {
            heading: "1. Tell us",
            body: ["Use the 'Withdraw from contract here' button at the bottom of every page or on your order. You need no account: your order number and email address are enough. A confirmation email follows straight away."],
          },
          {
            heading: "2. Send the items back",
            body: [`Send the items back within ${WITHDRAWAL_DAYS} days of telling us, to: ${RETURN_ADDRESS}. Return postage is yours to pay.`],
          },
          {
            heading: "3. Refund",
            body: [
              "We refund the price, including the original shipping cost when you return everything, within 14 days of your notice, through the payment method you used. We may wait until the items are back with us.",
              "If you withdraw before we have shipped, we cancel the order and refund straight away.",
            ],
          },
        ],
      },
    },
  };

  return docs[page][locale];
}
