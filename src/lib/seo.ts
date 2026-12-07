import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/locales";
import { APP_NAME, CURRENCY, SERVER_URL } from "@/lib/constants";
import { priceRange, totalStock } from "@/lib/catalog";
import { isOwnPhoto } from "@/lib/product-photos";
import type { Product } from "@/types";

/**
 * Spaak is a public demo, so search engines are told not to index it unless
 * SEO_INDEXING=true. Everything else (sitemap, language alternates, product
 * data) is produced either way, so it can be checked in the page source.
 */
export const indexingEnabled = () => process.env.SEO_INDEXING === "true";

/** Paths a search engine has no business crawling */
export const PRIVATE_PATHS = ["/admin", "/api", "/cart", "/shipping-address", "/payment-method", "/place-order", "/order", "/user", "/sign-in", "/sign-up"];

export const absoluteUrl = (path: string) => new URL(path, SERVER_URL).toString();

/** Canonical URL for this language plus the same page in every language (hreflang). */
export function localizedAlternates(path: string, locale: string): Metadata["alternates"] {
  const languages: Record<string, string> = Object.fromEntries(LOCALES.map((l) => [l, `/${l}${path}`]));
  languages["x-default"] = `/${DEFAULT_LOCALE}${path}`;
  return { canonical: `/${locale}${path}`, languages };
}

/**
 * Open Graph fields every page shares. Next.js replaces a parent's openGraph
 * object rather than merging it, so pages that set their own spread this in.
 */
export function openGraphBase(locale: string) {
  return {
    siteName: APP_NAME,
    type: "website" as const,
    locale: locale === "en" ? "en_IE" : "nl_NL",
    images: [{ url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: `${APP_NAME}` }],
  };
}

/** First sentence-ish of a text, cut on a word boundary for meta descriptions. */
export function summary(text: string, max = 155) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

/**
 * schema.org Product data for search results: brand, price (a range when
 * variants differ), stock and the rating when there are reviews. Only facts
 * the page also shows.
 */
export function productJsonLd(product: Product, url: string, description: string) {
  const { min, max } = priceRange(product);
  const inStock = totalStock(product) > 0;
  const availability = `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`;
  const photos = product.images.filter(isOwnPhoto).map(absoluteUrl);
  const offers =
    min === max
      ? { "@type": "Offer", price: min.toFixed(2), priceCurrency: CURRENCY, availability, url }
      : {
          "@type": "AggregateOffer",
          lowPrice: min.toFixed(2),
          highPrice: max.toFixed(2),
          offerCount: product.variants.length,
          priceCurrency: CURRENCY,
          availability,
          url,
        };

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description,
    brand: { "@type": "Brand", name: product.brand },
    sku: product.variants[0]?.sku,
    ...(photos.length > 0 ? { image: photos } : {}),
    offers,
    ...(product.numReviews > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(product.rating).toFixed(1), reviewCount: product.numReviews } }
      : {}),
  };
}

/** Safe to drop into a script tag: no "</script>" can close it early. */
export const jsonLdScript = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export const SITE_NAME = APP_NAME;
