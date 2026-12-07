import { ShopperError } from "@/lib/i18n/messages";

/**
 * The two seeded accounts are shared with everyone who tries the demo. When
 * DEMO_ACCOUNTS_LOCKED=true (the public deployment), they cannot change what
 * other visitors see or lock them out: their own name and password, products
 * and users. Orders, returns, coupons and stock moves stay open to try.
 * Local development leaves the switch off.
 */
export const DEMO_ACCOUNT_EMAILS = ["admin@example.com", "user@example.com"] as const;

export const demoAccountsLocked = () => process.env.DEMO_ACCOUNTS_LOCKED === "true";

export function isLockedDemoAccount(user: { email?: string | null } | null | undefined) {
  return demoAccountsLocked() && !!user?.email && (DEMO_ACCOUNT_EMAILS as readonly string[]).includes(user.email.toLowerCase());
}

/** Stops a shared demo account from making a change that would affect other visitors. */
export function assertNotLockedDemoAccount(user: { email?: string | null } | null | undefined) {
  if (isLockedDemoAccount(user)) {
    throw new ShopperError("demoLocked", "This is a shared demo account, so this change is switched off. Create your own account to try it.");
  }
}
