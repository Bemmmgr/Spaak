-- Prices include Dutch VAT; products and order lines record the rate
ALTER TABLE "Product" ADD COLUMN "vatRate" INTEGER NOT NULL DEFAULT 21;
ALTER TABLE "OrderItem" ADD COLUMN "vatRate" INTEGER NOT NULL DEFAULT 21;

-- Customer-facing order numbers; existing orders get one from their id
ALTER TABLE "Order" ADD COLUMN "orderNumber" TEXT;
UPDATE "Order" SET "orderNumber" = 'SPK-' || upper(substr(replace("id"::text, '-', ''), 1, 8)) WHERE "orderNumber" IS NULL;
ALTER TABLE "Order" ALTER COLUMN "orderNumber" SET NOT NULL;
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");
