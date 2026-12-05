import "server-only";
import { prisma } from "@/db/prisma";
import { requireAdminUser } from "@/lib/auth-guard";

export async function listCouponsForAdmin() {
  await requireAdminUser();
  return prisma.coupon.findMany({ orderBy: [{ active: "desc" }, { createdAt: "desc" }] });
}
