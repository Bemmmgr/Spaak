import { describe, expect, test } from "@jest/globals";
import { jsonLdScript, localizedAlternates, productJsonLd, summary } from "@/lib/seo";
import type { Product } from "@/types";

const product = (overrides: Partial<Product> = {}) =>
  ({
    id: "p1",
    name: "Greenline 50 voorlicht",
    slug: "axa-greenline-50",
    brand: "AXA",
    price: "39.95",
    rating: "4.6",
    numReviews: 23,
    images: ["/images/categories/lights.jpg"],
    variants: [
      { id: "v1", sku: "AXA-GL50-S", option1: "Stuur", option2: "", price: null, stock: 4, wasPrice: null },
      { id: "v2", sku: "AXA-GL50-V", option1: "Voorvork", option2: "", price: "44.95", stock: 0, wasPrice: null },
    ],
    ...overrides,
  }) as unknown as Product;

describe("SEO helpers", () => {
  test("alternates point at the same page in every language plus a default", () => {
    expect(localizedAlternates("/deals", "en")).toEqual({
      canonical: "/en/deals",
      languages: { nl: "/nl/deals", en: "/en/deals", "x-default": "/nl/deals" },
    });
  });

  test("a summary is cut on a word and marked", () => {
    const text = "word ".repeat(60);
    const short = summary(text, 40);
    expect(short.length).toBeLessThanOrEqual(40);
    expect(short.endsWith("…")).toBe(true);
    expect(summary("Short text.")).toBe("Short text.");
  });

  test("variants with different prices give a price range, in stock if any variant is", () => {
    const data = productJsonLd(product(), "https://example.com/nl/product/axa-greenline-50", "A light.");
    expect(data.offers).toMatchObject({ "@type": "AggregateOffer", lowPrice: "39.95", highPrice: "44.95", availability: "https://schema.org/InStock" });
    expect(data.aggregateRating).toEqual({ "@type": "AggregateRating", ratingValue: "4.6", reviewCount: 23 });
    // Shared category photos are not the product's own picture
    expect(data).not.toHaveProperty("image");
  });

  test("no rating is claimed without reviews, and one price gives a single offer", () => {
    const data = productJsonLd(
      product({ numReviews: 0, variants: [{ id: "v1", sku: "X", option1: "", option2: "", price: null, stock: 0, wasPrice: null }] as Product["variants"] }),
      "https://example.com/x",
      "",
    );
    expect(data).not.toHaveProperty("aggregateRating");
    expect(data.offers).toMatchObject({ "@type": "Offer", price: "39.95", availability: "https://schema.org/OutOfStock" });
  });

  test("JSON-LD cannot close its script tag", () => {
    expect(jsonLdScript({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});
