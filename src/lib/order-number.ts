// Order numbers customers see: "SPK-" and 8 characters. Random rather than
// sequential so they do not reveal how many orders the shop takes; the
// alphabet leaves out 0, O, 1, I and L, which are easy to mix up when read
// out. 31^8 ≈ 8.5 × 10^11 combinations; a clash is caught by the unique index
// and the order is retried with a new number.

export const ORDER_NUMBER_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const LENGTH = 8;

/** A random reference such as SPK-7KQ4M2XD or RET-4KQ7M2XD. */
export function newReference(prefix: string, random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const size = ORDER_NUMBER_ALPHABET.length;
  // Bytes at or above this limit would make some characters more likely than others
  const limit = 256 - (256 % size);
  let code = "";
  while (code.length < LENGTH) {
    for (const byte of random(LENGTH * 2)) {
      if (byte < limit && code.length < LENGTH) code += ORDER_NUMBER_ALPHABET[byte % size];
    }
  }
  return `${prefix}-${code}`;
}

export function newOrderNumber(random?: (n: number) => Uint8Array): string {
  return newReference("SPK", random);
}

/** Withdrawal numbers use the same scheme with their own prefix. */
export function newWithdrawalNumber(random?: (n: number) => Uint8Array): string {
  return newReference("RET", random);
}

/**
 * True when a Prisma error is a unique-constraint clash on the given column.
 * The column appears in `meta.target`, or deeper in `meta` when the error
 * comes through a driver adapter, so the whole of `meta` is searched.
 */
export function isUniqueClash(error: unknown, column: string) {
  const e = error as { name?: string; code?: string; meta?: unknown };
  return e?.name === "PrismaClientKnownRequestError" && e.code === "P2002" && JSON.stringify(e.meta ?? {}).includes(column);
}

/** True when a Prisma error is a unique-constraint clash on the order number. */
export function isOrderNumberClash(error: unknown) {
  return isUniqueClash(error, "orderNumber");
}
