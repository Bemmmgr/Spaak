import { beforeEach, describe, expect, test } from "@jest/globals";
// jest.mock is used through the global so the transform hoists it above the imports
import { db, resetDb, session, setSession } from "./support/mocks";

jest.mock("@/auth", () => ({ auth: jest.fn(async () => session.current), signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/db/prisma", () => ({ prisma: db }));
jest.mock("@/generated/prisma/client", () => ({ Prisma: {} }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("@/email", () => ({ sendPurchaseReceipt: jest.fn(), sendWithdrawalConfirmation: jest.fn() }));
jest.mock("query-string", () => ({ __esModule: true, default: {} }));

import { deleteAddress, saveAddress, setDefaultAddress } from "@/lib/actions/address.actions";
import { shippingAddressSchema } from "@/lib/validators";

const anna = { fullName: "Anna Jansen", streetAddress: "Kade 1", city: "Leiden", postalCode: "2311aa", country: "Nederland" };

beforeEach(() => {
  resetDb();
  setSession({ id: "user-1" });
});

describe("Dutch postcodes", () => {
  test("are checked and written as 1234 AB", () => {
    expect(shippingAddressSchema.parse(anna).postalCode).toBe("2311 AA");
    expect(() => shippingAddressSchema.parse({ ...anna, postalCode: "0123 AB" })).toThrow();
    expect(() => shippingAddressSchema.parse({ ...anna, postalCode: "23111" })).toThrow();
  });

  test("other countries keep their own format", () => {
    expect(shippingAddressSchema.parse({ ...anna, country: "Belgium", postalCode: "1000" }).postalCode).toBe("1000");
  });
});

describe("the address book", () => {
  test("the first address becomes the default", async () => {
    db.address.count.mockResolvedValue(0);
    db.address.create.mockResolvedValue({ id: "a1" });

    await expect(saveAddress(anna)).resolves.toMatchObject({ success: true, id: "a1" });
    expect(db.address.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: "user-1", postalCode: "2311 AA", isDefault: true }),
    });
  });

  test("a later address is not the default unless asked, and then replaces it", async () => {
    db.address.count.mockResolvedValue(2);
    db.address.create.mockResolvedValue({ id: "a3" });

    await saveAddress({ ...anna, makeDefault: true });
    expect(db.address.create).toHaveBeenCalledWith({ data: expect.objectContaining({ isDefault: false }) });
    expect(db.address.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", isDefault: true, id: { not: "a3" } },
      data: { isDefault: false },
    });
    expect(db.address.updateMany).toHaveBeenCalledWith({ where: { userId: "user-1", id: "a3" }, data: { isDefault: true } });
  });

  test("there is a limit of ten", async () => {
    db.address.count.mockResolvedValue(10);
    await expect(saveAddress(anna)).resolves.toEqual({ success: false, message: "You can save up to 10 addresses" });
    expect(db.address.create).not.toHaveBeenCalled();
  });

  test("editing touches only the customer's own address", async () => {
    db.address.count.mockResolvedValue(1);
    db.address.updateMany.mockResolvedValue({ count: 0 });
    await expect(saveAddress({ ...anna, id: "someone-elses" })).resolves.toEqual({ success: false, message: "Address not found" });
    expect(db.address.updateMany).toHaveBeenCalledWith({ where: { id: "someone-elses", userId: "user-1" }, data: expect.any(Object) });
  });

  test("deleting the default hands it to the oldest remaining address", async () => {
    db.address.findFirst.mockResolvedValueOnce({ isDefault: true }).mockResolvedValueOnce({ id: "a2" });
    await expect(deleteAddress("a1")).resolves.toMatchObject({ success: true });
    expect(db.address.delete).toHaveBeenCalledWith({ where: { id: "a1" } });
    expect(db.address.updateMany).toHaveBeenCalledWith({ where: { userId: "user-1", id: "a2" }, data: { isDefault: true } });
  });

  test("another customer's address cannot be made default or deleted", async () => {
    db.address.count.mockResolvedValue(0);
    db.address.findFirst.mockResolvedValue(null);
    await expect(setDefaultAddress("a9")).resolves.toMatchObject({ success: false });
    await expect(deleteAddress("a9")).resolves.toMatchObject({ success: false });
    expect(db.address.updateMany).not.toHaveBeenCalled();
    expect(db.address.delete).not.toHaveBeenCalled();
  });
});
