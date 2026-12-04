-- Order status replaces the isPaid / isDelivered flags
CREATE TYPE "OrderStatus" AS ENUM ('PENDING_PAYMENT', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED');

ALTER TABLE "Order"
    ADD COLUMN "status" "OrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    ADD COLUMN "expiresAt" TIMESTAMP(6),
    ADD COLUMN "checkoutKey" UUID,
    ADD COLUMN "carrier" TEXT,
    ADD COLUMN "trackingNumber" TEXT,
    ADD COLUMN "shippedAt" TIMESTAMP(6),
    ADD COLUMN "cancelledAt" TIMESTAMP(6),
    ADD COLUMN "cancelReason" TEXT;

-- Map existing orders. Unpaid orders from before stock reservation held no
-- stock and are long past the 30-minute payment window, so they become
-- expired cancellations with nothing to release.
UPDATE "Order" SET "status" = 'DELIVERED' WHERE "isDelivered" = true;
UPDATE "Order" SET "status" = 'PAID' WHERE "isPaid" = true AND "isDelivered" = false;
UPDATE "Order"
SET "status" = 'CANCELLED', "cancelledAt" = (now() AT TIME ZONE 'UTC'), "cancelReason" = 'EXPIRED'
WHERE "isPaid" = false AND "isDelivered" = false;

ALTER TABLE "Order" DROP COLUMN "isPaid", DROP COLUMN "isDelivered";

CREATE UNIQUE INDEX "Order_checkoutKey_key" ON "Order"("checkoutKey");
CREATE INDEX "Order_status_expiresAt_idx" ON "Order"("status", "expiresAt");

CREATE TABLE "OrderEvent" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "orderId" UUID NOT NULL,
    "fromStatus" "OrderStatus",
    "toStatus" "OrderStatus" NOT NULL,
    "actor" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "OrderEvent_orderId_createdAt_idx" ON "OrderEvent"("orderId", "createdAt");

ALTER TABLE "OrderEvent" ADD CONSTRAINT "OrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Start each existing order's history with its mapped status
INSERT INTO "OrderEvent" ("orderId", "fromStatus", "toStatus", "actor", "note")
SELECT "id", NULL, "status", 'system', 'Migrated from the paid and delivered flags' FROM "Order";
