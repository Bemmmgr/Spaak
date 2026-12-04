import { describe, expect, test } from "@jest/globals";
import { ORDER_NUMBER_ALPHABET, isOrderNumberClash, newOrderNumber } from "@/lib/order-number";

describe("order numbers", () => {
  test("look like SPK- and 8 characters without 0, O, 1, I or L", () => {
    for (let i = 0; i < 200; i++) {
      const number = newOrderNumber();
      expect(number).toMatch(/^SPK-[A-Z0-9]{8}$/);
      expect(number.slice(4)).not.toMatch(/[01OIL]/);
    }
  });

  test("bytes that would bias the alphabet are skipped", () => {
    // 31 characters: bytes 248–255 are rejected, so 250 must not become a character
    const bytes = [250, 0, 250, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
    expect(newOrderNumber(() => Uint8Array.from(bytes))).toBe(`SPK-${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ORDER_NUMBER_ALPHABET[i]).join("")}`);
  });

  test("a unique clash on the order number is recognised, other clashes are not", () => {
    expect(isOrderNumberClash({ name: "PrismaClientKnownRequestError", code: "P2002", meta: { target: ["orderNumber"] } })).toBe(true);
    expect(isOrderNumberClash({ name: "PrismaClientKnownRequestError", code: "P2002", meta: { target: ["email"] } })).toBe(false);
    // Through a driver adapter the column sits deeper in meta
    expect(
      isOrderNumberClash({
        name: "PrismaClientKnownRequestError",
        code: "P2002",
        meta: { modelName: "Order", driverAdapterError: { cause: { constraint: { fields: ["orderNumber"] } } } },
      }),
    ).toBe(true);
    expect(isOrderNumberClash(new Error("boom"))).toBe(false);
  });
});
