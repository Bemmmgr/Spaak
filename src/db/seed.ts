import "dotenv/config";
import { createPrismaClient } from "./prisma";
import { resetDemoData } from "./reset";

// Replaces the development database with the catalogue in src/db/catalog
// and fresh demo data (the scheduled demo reset runs the same function).
const prisma = createPrismaClient();

resetDemoData(prisma)
  .then((r) => {
    console.log(
      `Seeded ${r.categories} categories with ${r.subcategories} subcategories, ${r.products} products and ${r.coupons} coupons; ${r.reduced} products are on offer.`,
    );
    console.log(`Demo data: ${r.customers} customers, ${r.orders} orders, ${r.withdrawals} returns, ${r.reviews} reviews.`);
  })
  .catch((error) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
