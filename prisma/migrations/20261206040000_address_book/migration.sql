-- Saved addresses replace the single address on the user
CREATE TABLE "Address" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "streetAddress" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "postalCode" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Address_userId_idx" ON "Address"("userId");

ALTER TABLE "Address" ADD CONSTRAINT "Address_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Each user's existing address becomes their default
INSERT INTO "Address" ("userId", "fullName", "streetAddress", "city", "postalCode", "country", "isDefault")
SELECT "id",
       COALESCE("address"->>'fullName', ''),
       COALESCE("address"->>'streetAddress', ''),
       COALESCE("address"->>'city', ''),
       COALESCE("address"->>'postalCode', ''),
       COALESCE("address"->>'country', ''),
       true
FROM "User"
WHERE "address" IS NOT NULL AND "address"->>'streetAddress' IS NOT NULL;

ALTER TABLE "User" DROP COLUMN "address";
