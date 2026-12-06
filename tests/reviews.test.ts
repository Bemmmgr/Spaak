import { beforeEach, describe, expect, test } from "@jest/globals";
// jest.mock is used through the global so the transform hoists it above the imports
import { db, resetDb, session, setSession } from "./support/mocks";

jest.mock("@/auth", () => ({ auth: jest.fn(async () => session.current), signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/db/prisma", () => ({ prisma: db }));
jest.mock("@/generated/prisma/client", () => ({ Prisma: {} }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("@/email", () => ({ sendPurchaseReceipt: jest.fn(), sendWithdrawalConfirmation: jest.fn() }));
jest.mock("query-string", () => ({ __esModule: true, default: {} }));

import { saveReview } from "@/lib/actions/review.actions";
import { parseFilters, queryCatalog } from "@/lib/catalog-filters";
import type { Product } from "@/types";

const review = { productId: "p1", title: "Bright and sturdy", description: "Lights up the whole street.", rating: 5 };

beforeEach(() => {
  resetDb();
  setSession({ id: "user-1" });
  db.product.findFirst.mockResolvedValue({ slug: "rear-light" });
});

describe("writing a review", () => {
  test("needs a signed-in customer", async () => {
    setSession(null);
    await expect(saveReview(review)).resolves.toEqual({ success: false, message: "Please sign in to continue" });
    expect(db.review.upsert).not.toHaveBeenCalled();
  });

  test("only customers who received the product may review it", async () => {
    db.orderItem.count.mockResolvedValue(0);
    await expect(saveReview(review)).resolves.toEqual({
      success: false,
      message: "Only customers who received this product can review it",
    });
    expect(db.orderItem.count).toHaveBeenCalledWith({ where: { productId: "p1", order: { userId: "user-1", status: "DELIVERED" } } });
    expect(db.review.upsert).not.toHaveBeenCalled();
  });

  test("one review per customer: writing again edits it, and the average is worked out again", async () => {
    db.orderItem.count.mockResolvedValue(1);
    db.review.aggregate.mockResolvedValue({ _avg: { rating: 4.333333 }, _count: { _all: 3 } });

    await expect(saveReview(review)).resolves.toEqual({ success: true, message: "Review saved" });
    expect(db.review.upsert).toHaveBeenCalledWith({
      where: { userId_productId: { userId: "user-1", productId: "p1" } },
      update: { title: "Bright and sturdy", description: "Lights up the whole street.", rating: 5 },
      create: expect.objectContaining({ userId: "user-1", productId: "p1", isVerifiedPurchase: true }),
    });
    expect(db.product.update).toHaveBeenCalledWith({ where: { id: "p1" }, data: { rating: 4.33, numReviews: 3 } });
  });

  test("the customer cannot be set from the browser", async () => {
    db.orderItem.count.mockResolvedValue(1);
    db.review.aggregate.mockResolvedValue({ _avg: { rating: 5 }, _count: { _all: 1 } });
    await saveReview({ ...review, userId: "someone-else" } as typeof review);
    expect(db.review.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { userId_productId: { userId: "user-1", productId: "p1" } } }));
  });
});

describe("rating in the catalogue", () => {
  const make = (slug: string, rating: string, numReviews: number) =>
    ({
      id: slug,
      slug,
      name: slug,
      brand: "AXA",
      price: "10.00",
      rating,
      numReviews,
      createdAt: "2026-01-01T00:00:00Z",
      category: { slug: "locks", name: "Locks", option1Label: null, option2Label: null, parent: null },
      specs: [],
      variants: [{ id: `${slug}-v`, sku: slug, option1: "", option2: "", price: null, stock: 1, position: 0 }],
    }) as unknown as Product;
  const products = [make("good", "4.20", 12), make("fine", "3.40", 30), make("best", "4.80", 3), make("unrated", "0", 0)];

  test("'4 stars and up' keeps products rated 4 or more", () => {
    const result = queryCatalog(products, parseFilters({ rating: "4" }), { detailed: false });
    expect(result.items.map((p) => p.slug).sort()).toEqual(["best", "good"]);
  });

  test("best rated sorts by average, then by number of reviews", () => {
    const result = queryCatalog([...products, make("also-best", "4.80", 40)], parseFilters({ sort: "rating" }), { detailed: false });
    expect(result.items.map((p) => p.slug)).toEqual(["also-best", "best", "good", "fine", "unrated"]);
  });

  test("an unknown threshold is ignored", () => {
    expect(parseFilters({ rating: "2" }).minRating).toBe(0);
  });
});
