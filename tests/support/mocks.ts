import { jest } from "@jest/globals";

// Shared doubles for Server Action tests: the session comes from setSession(),
// and every Prisma call goes to a jest.fn that a test can inspect or program.

type Fn = jest.Mock<(...args: any[]) => any>;
const fn = (): Fn => jest.fn<(...args: any[]) => any>();

export const session: { current: unknown } = { current: null };

export function setSession(user: { id: string; role?: string } | null) {
  session.current = user ? { user: { id: user.id, role: user.role ?? "user", name: "Test", email: "t@example.com" } } : null;
}

function model() {
  return {
    findFirst: fn(),
    findUnique: fn(),
    findMany: fn(),
    count: fn(),
    create: fn(),
    createMany: fn(),
    update: fn(),
    updateMany: fn(),
    delete: fn(),
    deleteMany: fn(),
    aggregate: fn(),
    upsert: fn(),
    groupBy: fn(),
  };
}

export const db = {
  user: model(),
  order: model(),
  orderItem: model(),
  orderEvent: model(),
  webhookEvent: model(),
  withdrawal: model(),
  refund: model(),
  coupon: model(),
  priceHistory: model(),
  address: model(),
  couponRedemption: model(),
  product: model(),
  productVariant: model(),
  productSpec: model(),
  category: model(),
  cart: model(),
  review: model(),
  $transaction: fn(),
  $queryRaw: fn(),
  $executeRaw: fn(),
};

export function resetDb() {
  for (const value of Object.values(db)) {
    if (typeof value === "function") (value as Fn).mockReset();
    else for (const m of Object.values(value)) (m as Fn).mockReset();
  }
  // Run transaction callbacks against the same doubles
  db.$transaction.mockImplementation(async (arg: unknown) =>
    typeof arg === "function" ? (arg as (tx: typeof db) => unknown)(db) : Promise.all(arg as unknown[]),
  );
  // Sweeps for expired unpaid orders find none unless a test programs findMany
  db.order.findMany.mockResolvedValue([]);
}
