-- One review per customer per product: keep each customer's latest
DELETE FROM "Review" r
USING "Review" newer
WHERE r."userId" = newer."userId"
  AND r."productId" = newer."productId"
  AND (r."createdAt", r."id") < (newer."createdAt", newer."id");

CREATE UNIQUE INDEX "Review_userId_productId_key" ON "Review"("userId", "productId");
CREATE INDEX "Review_productId_createdAt_idx" ON "Review"("productId", "createdAt");

-- Ratings again from the reviews that remain
UPDATE "Product" p
SET "rating" = COALESCE((SELECT ROUND(AVG(r."rating")::numeric, 2) FROM "Review" r WHERE r."productId" = p."id"), 0),
    "numReviews" = (SELECT COUNT(*) FROM "Review" r WHERE r."productId" = p."id");
