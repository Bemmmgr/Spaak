import "server-only";
import { prisma } from "@/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import { PAGE_SIZE } from "@/lib/constants";
import { requireAdminUser, requireUser } from "@/lib/auth-guard";

// Reads for Server Components. They are not Server Actions, so they cannot be
// called from the browser; each still checks who is asking.

/** Fields the admin screens show. Never the password hash. */
const ADMIN_USER_FIELDS = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

/** The signed-in user's checkout details. */
export async function getMyCheckoutDetails() {
  const { id } = await requireUser();
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      paymentMethod: true,
      addresses: { where: { isDefault: true }, take: 1, select: { fullName: true, streetAddress: true, city: true, postalCode: true, country: true } },
    },
  });
  if (!user) throw new Error("User not found");
  const { addresses, ...rest } = user;
  // The default address is the one the order will be sent to
  return { ...rest, address: addresses[0] ?? null };
}

export async function getUserForAdmin(id: string) {
  await requireAdminUser();
  return prisma.user.findUnique({ where: { id }, select: ADMIN_USER_FIELDS });
}

export async function listUsersForAdmin({
  query = "",
  limit = PAGE_SIZE,
  page,
}: {
  query?: string;
  limit?: number;
  page: number;
}) {
  await requireAdminUser();

  const where: Prisma.UserWhereInput =
    query && query !== "all"
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { role: { contains: query, mode: "insensitive" } },
          ],
        }
      : {};

  const [data, dataCount] = await Promise.all([
    prisma.user.findMany({
      where,
      select: ADMIN_USER_FIELDS,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: (page - 1) * limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { data, totalPages: Math.ceil(dataCount / limit) };
}
