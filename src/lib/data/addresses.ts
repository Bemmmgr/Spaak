import "server-only";
import { prisma } from "@/db/prisma";
import { requireUser } from "@/lib/auth-guard";

export const ADDRESS_FIELDS = {
  id: true,
  fullName: true,
  streetAddress: true,
  city: true,
  postalCode: true,
  country: true,
  isDefault: true,
} as const;

/** The signed-in customer's addresses, the default first. */
export async function listMyAddresses() {
  const { id: userId } = await requireUser();
  return prisma.address.findMany({
    where: { userId },
    select: ADDRESS_FIELDS,
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
}
