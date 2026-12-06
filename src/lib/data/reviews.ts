import "server-only";
import { prisma } from "@/db/prisma";
import { getSessionUser } from "@/lib/auth-guard";

/** True when the customer has received (an order delivered with) this product. */
export async function hasReceived(userId: string, productId: string) {
  const count = await prisma.orderItem.count({ where: { productId, order: { userId, status: "DELIVERED" } } });
  return count > 0;
}

export type ReviewView = {
  id: string;
  rating: number;
  title: string;
  description: string;
  createdAt: string;
  author: string;
  isVerifiedPurchase: boolean;
};

/**
 * Everything the product page shows about reviews: the reviews (newest
 * first), how many there are per star, and what the visitor may do.
 */
export async function getProductReviews(productId: string) {
  const viewer = await getSessionUser();
  const [rows, counts, mine, received] = await Promise.all([
    prisma.review.findMany({
      where: { productId },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.review.groupBy({ by: ["rating"], where: { productId }, _count: { _all: true } }),
    viewer ? prisma.review.findUnique({ where: { userId_productId: { userId: viewer.id, productId } } }) : null,
    viewer ? hasReceived(viewer.id, productId) : false,
  ]);

  const perStar = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: counts.find((c) => c.rating === stars)?._count._all ?? 0,
  }));

  // Only the first name is shown, so reviews do not publish full names
  const reviews: ReviewView[] = rows.map((row) => ({
    id: row.id,
    rating: row.rating,
    title: row.title,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
    author: row.user.name.split(" ")[0],
    isVerifiedPurchase: row.isVerifiedPurchase,
  }));

  const access = !viewer ? "signedOut" : received ? "canReview" : "notReceived";
  return {
    reviews,
    perStar,
    access: access as "signedOut" | "notReceived" | "canReview",
    mine: mine ? { title: mine.title, description: mine.description, rating: mine.rating } : null,
  };
}
