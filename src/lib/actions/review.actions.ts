"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/db/prisma";
import { requireUser } from "../auth-guard";
import { hasReceived } from "../data/reviews";
import { shopperMessages } from "../i18n/action-messages";
import { ShopperError } from "../i18n/messages";
import { insertReviewSchema } from "../validators";

// Reviews come from customers who received the product: one per customer
// per product, and writing again edits it. The product's average and count
// are worked out again in the same transaction.
export async function saveReview(data: { productId: string; title: string; description: string; rating: number }) {
  const m = await shopperMessages();
  try {
    const { id: userId } = await requireUser();
    const review = insertReviewSchema.parse({ ...data, userId });

    const product = await prisma.product.findFirst({ where: { id: review.productId }, select: { slug: true } });
    if (!product) throw new ShopperError("productNotFound", "Product not found");
    if (!(await hasReceived(userId, review.productId))) {
      throw new ShopperError("reviewNotReceived", "Only customers who received this product can review it");
    }

    await prisma.$transaction(async (tx) => {
      const fields = { title: review.title, description: review.description, rating: review.rating };
      await tx.review.upsert({
        where: { userId_productId: { userId, productId: review.productId } },
        update: fields,
        create: { ...fields, userId, productId: review.productId, isVerifiedPurchase: true },
      });

      const stats = await tx.review.aggregate({
        where: { productId: review.productId },
        _avg: { rating: true },
        _count: { _all: true },
      });
      await tx.product.update({
        where: { id: review.productId },
        data: { rating: Math.round((stats._avg.rating ?? 0) * 100) / 100, numReviews: stats._count._all },
      });
    });

    revalidatePath(`/product/${product.slug}`);
    return { success: true, message: m.t("reviewSaved") };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}
