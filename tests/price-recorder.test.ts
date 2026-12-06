import { beforeEach, describe, expect, test } from "@jest/globals";
import { db, resetDb } from "./support/mocks";

jest.mock("@/db/prisma", () => ({ prisma: db }));

import { recordPriceChanges, withSales } from "@/lib/data/price-history";

beforeEach(() => resetDb());

describe("recording prices", () => {
  test("only variants whose effective price changed get a new entry", async () => {
    const now = new Date("2026-12-06T12:00:00Z");
    db.product.findUnique.mockResolvedValue({
      price: "44.95",
      variants: [
        // Falls back to the product price, which went from 49.95 to 44.95
        { id: "v1", price: null, priceHistory: [{ price: "49.95" }] },
        // Own price, unchanged
        { id: "v2", price: "54.95", priceHistory: [{ price: "54.95" }] },
        // New variant without history
        { id: "v3", price: null, priceHistory: [] },
      ],
    });

    await expect(recordPriceChanges(db as never, "p1", now)).resolves.toBe(2);
    expect(db.priceHistory.create).toHaveBeenCalledWith({ data: { variantId: "v1", price: "44.95", effectiveFrom: now } });
    expect(db.priceHistory.create).toHaveBeenCalledWith({ data: { variantId: "v3", price: "44.95", effectiveFrom: now } });
    expect(db.priceHistory.create).toHaveBeenCalledTimes(2);
  });

  test("pages get the 'was' price, never the raw history", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    const product = withSales(
      {
        variants: [
          {
            id: "v1",
            priceHistory: [
              { price: "49.95", effectiveFrom: new Date("2026-08-01T00:00:00Z") },
              { price: "39.95", effectiveFrom: new Date("2026-12-02T00:00:00Z") },
            ],
          },
        ],
      },
      now,
    );
    expect(product.variants[0]).toEqual({ id: "v1", wasPrice: "49.95", saleSince: "2026-12-02T00:00:00.000Z" });
  });
});
