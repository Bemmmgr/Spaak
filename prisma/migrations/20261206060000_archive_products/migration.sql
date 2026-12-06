-- Products are archived (hidden from the shop) instead of deleted once ordered
ALTER TABLE "Product" ADD COLUMN "archivedAt" TIMESTAMP(6);
CREATE INDEX "Product_archivedAt_idx" ON "Product"("archivedAt");
