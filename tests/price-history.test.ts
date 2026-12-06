import { describe, expect, test } from "@jest/globals";
import { saleFrom } from "@/lib/price-history";
import { cardPrice } from "@/lib/catalog";
import { cartLine, priceOrder } from "@/lib/pricing";
import { parseFilters, queryCatalog } from "@/lib/catalog-filters";
import type { Product } from "@/types";

const now = new Date("2026-12-06T12:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 3600_000);

describe("Omnibus reductions", () => {
  test("a cut shows the lowest price of the 30 days before it", () => {
    expect(saleFrom([{ price: "49.95", effectiveFrom: daysAgo(120) }, { price: "39.95", effectiveFrom: daysAgo(4) }], now)).toEqual({
      price: "39.95",
      wasPrice: "49.95",
      since: daysAgo(4).toISOString(),
      percentOff: 20,
    });
  });

  test("raising the price just before a cut does not make the raise the 'was' price", () => {
    const sale = saleFrom(
      [
        { price: "49.95", effectiveFrom: daysAgo(120) },
        { price: "54.95", effectiveFrom: daysAgo(12) },
        { price: "39.95", effectiveFrom: daysAgo(3) },
      ],
      now,
    );
    expect(sale?.wasPrice).toBe("49.95");
  });

  test("a lower price earlier in the window is the reference, so a 'cut' back to it is no reduction", () => {
    expect(
      saleFrom(
        [
          { price: "39.95", effectiveFrom: daysAgo(120) },
          { price: "49.95", effectiveFrom: daysAgo(20) },
          { price: "39.95", effectiveFrom: daysAgo(2) },
        ],
        now,
      ),
    ).toBeNull();
  });

  test("prices older than the window only count if still in force when it opened", () => {
    // 29.95 ended 40 days before the cut; 49.95 was in force for the whole window
    const sale = saleFrom(
      [
        { price: "29.95", effectiveFrom: daysAgo(200) },
        { price: "49.95", effectiveFrom: daysAgo(80) },
        { price: "39.95", effectiveFrom: daysAgo(5) },
      ],
      now,
    );
    expect(sale?.wasPrice).toBe("49.95");
  });

  test("no reduction for a single price, a raise, a future price or an old cut", () => {
    expect(saleFrom([{ price: "49.95", effectiveFrom: daysAgo(10) }], now)).toBeNull();
    expect(saleFrom([{ price: "39.95", effectiveFrom: daysAgo(60) }, { price: "49.95", effectiveFrom: daysAgo(2) }], now)).toBeNull();
    expect(saleFrom([{ price: "49.95", effectiveFrom: daysAgo(60) }, { price: "39.95", effectiveFrom: daysAgo(-1) }], now)).toBeNull();
    expect(saleFrom([{ price: "49.95", effectiveFrom: daysAgo(90) }, { price: "39.95", effectiveFrom: daysAgo(31) }], now)).toBeNull();
  });
});

describe("reduced items in the shop", () => {
  const product = {
    id: "p1",
    slug: "rear-light",
    name: "Rear light",
    brand: "AXA",
    price: "49.95",
    createdAt: daysAgo(100).toISOString(),
    category: { slug: "rear-lights", name: "Rear lights", option1Label: null, option2Label: null, parent: { slug: "lights", name: "Lights" } },
    specs: [],
    variants: [
      { id: "v1", sku: "A", option1: "", option2: "", price: "39.95", stock: 3, position: 0, wasPrice: "49.95" },
      { id: "v2", sku: "B", option1: "", option2: "", price: null, stock: 3, position: 1, wasPrice: null },
    ],
  } as unknown as Product;

  test("a card shows the cheapest variant with its 'was' price", () => {
    expect(cardPrice(product)).toEqual({ min: 39.95, max: 49.95, wasPrice: 49.95, percentOff: 20 });
  });

  test("the offers filter keeps products with a reduced variant", () => {
    const plain = { ...product, id: "p2", slug: "plain", variants: [{ ...product.variants[1], id: "v3" }] } as Product;
    const result = queryCatalog([product, plain], { ...parseFilters({}), onSale: true }, { detailed: false });
    expect(result.items.map((p) => p.slug)).toEqual(["rear-light"]);
    expect(parseFilters({ sale: "1" }).onSale).toBe(true);
  });

  test("a reduced cart line is marked on sale and gets no coupon discount", () => {
    // cartLine judges against the real clock
    const ago = (days: number) => new Date(Date.now() - days * 24 * 3600_000);
    const variant = {
      id: "v1",
      productId: "p1",
      sku: "A",
      option1: "",
      option2: "",
      price: "39.95",
      stock: 3,
      product: { name: "Rear light", slug: "rear-light", images: [], price: "49.95", vatRate: 21 },
      priceHistory: [
        { price: "49.95", effectiveFrom: ago(60) },
        { price: "39.95", effectiveFrom: ago(2) },
      ],
    };
    const line = cartLine(variant, 1);
    expect(line.onSale).toBe(true);
    expect(priceOrder([line], { type: "PERCENT", value: "10" }).discountPrice).toBe("0.00");
  });
});
