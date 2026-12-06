-- Price history per variant, for the lowest price in the 30 days before a reduction
CREATE TABLE "PriceHistory" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "variantId" UUID NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "effectiveFrom" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PriceHistory_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PriceHistory_variantId_effectiveFrom_idx" ON "PriceHistory"("variantId", "effectiveFrom");

ALTER TABLE "PriceHistory" ADD CONSTRAINT "PriceHistory_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing variants start their history with today's price
INSERT INTO "PriceHistory" ("variantId", "price", "effectiveFrom")
SELECT v."id", COALESCE(v."price", p."price"), p."createdAt"
FROM "ProductVariant" v JOIN "Product" p ON p."id" = v."productId";
