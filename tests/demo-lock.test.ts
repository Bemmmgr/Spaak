import { afterEach, describe, expect, test } from "@jest/globals";
import { assertNotLockedDemoAccount, isLockedDemoAccount } from "@/lib/demo";
import { ShopperError } from "@/lib/i18n/messages";

describe("shared demo accounts", () => {
  afterEach(() => {
    delete process.env.DEMO_ACCOUNTS_LOCKED;
  });

  test("are open in local development", () => {
    expect(isLockedDemoAccount({ email: "admin@example.com" })).toBe(false);
    expect(() => assertNotLockedDemoAccount({ email: "user@example.com" })).not.toThrow();
  });

  test("are locked on the public demo, whatever the email case", () => {
    process.env.DEMO_ACCOUNTS_LOCKED = "true";
    expect(isLockedDemoAccount({ email: "Admin@Example.com" })).toBe(true);
    expect(() => assertNotLockedDemoAccount({ email: "user@example.com" })).toThrow(ShopperError);
  });

  test("never lock a visitor's own account", () => {
    process.env.DEMO_ACCOUNTS_LOCKED = "true";
    expect(isLockedDemoAccount({ email: "anna@example.org" })).toBe(false);
    expect(isLockedDemoAccount(null)).toBe(false);
  });
});
