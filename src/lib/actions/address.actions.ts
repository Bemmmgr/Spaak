"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/db/prisma";
import { requireUser } from "../auth-guard";
import { MAX_ADDRESSES } from "../constants";
import { shopperMessages } from "../i18n/action-messages";
import { ShopperError } from "../i18n/messages";
import { shippingAddressSchema } from "../validators";

// The customer's address book. Exactly one address is the default once there
// is any: the first one saved, or whichever the customer picks. Each change
// runs in a transaction so the default is never lost or doubled.

type Tx = Omit<typeof prisma, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;

async function makeDefault(tx: Tx, userId: string, addressId: string) {
  await tx.address.updateMany({ where: { userId, isDefault: true, id: { not: addressId } }, data: { isDefault: false } });
  await tx.address.updateMany({ where: { userId, id: addressId }, data: { isDefault: true } });
}

const refresh = () => {
  revalidatePath("/user/addresses");
  revalidatePath("/shipping-address");
};

/** Adds an address, or edits one of the customer's own when `id` is given. */
export async function saveAddress(input: { id?: string; makeDefault?: boolean } & Record<string, unknown>) {
  const m = await shopperMessages();
  try {
    const { id: userId } = await requireUser();
    const address = shippingAddressSchema.parse(input);

    const saved = await prisma.$transaction(async (tx) => {
      const count = await tx.address.count({ where: { userId } });
      let addressId = input.id;

      if (addressId) {
        const { count: changed } = await tx.address.updateMany({ where: { id: addressId, userId }, data: address });
        if (changed === 0) throw new ShopperError("addressNotFound", "Address not found");
      } else {
        if (count >= MAX_ADDRESSES) {
          throw new ShopperError("addressLimit", `You can save up to ${MAX_ADDRESSES} addresses`, { max: MAX_ADDRESSES });
        }
        addressId = (await tx.address.create({ data: { ...address, userId, isDefault: count === 0 } })).id;
      }

      if (input.makeDefault) await makeDefault(tx, userId, addressId);
      return addressId;
    });

    refresh();
    return { success: true, message: m.t("addressSaved"), id: saved };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

/** Makes one of the customer's addresses the default (checkout uses it). */
export async function setDefaultAddress(addressId: string) {
  const m = await shopperMessages();
  try {
    const { id: userId } = await requireUser();
    await prisma.$transaction(async (tx) => {
      const owned = await tx.address.count({ where: { id: addressId, userId } });
      if (!owned) throw new ShopperError("addressNotFound", "Address not found");
      await makeDefault(tx, userId, addressId);
    });
    refresh();
    return { success: true, message: m.t("defaultAddressSet") };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}

/** Deletes an address; if it was the default, the oldest remaining one takes over. */
export async function deleteAddress(addressId: string) {
  const m = await shopperMessages();
  try {
    const { id: userId } = await requireUser();
    await prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({ where: { id: addressId, userId }, select: { isDefault: true } });
      if (!address) throw new ShopperError("addressNotFound", "Address not found");
      await tx.address.delete({ where: { id: addressId } });
      if (address.isDefault) {
        const next = await tx.address.findFirst({ where: { userId }, orderBy: { createdAt: "asc" }, select: { id: true } });
        if (next) await makeDefault(tx, userId, next.id);
      }
    });
    refresh();
    return { success: true, message: m.t("addressDeleted") };
  } catch (error) {
    return { success: false, message: m.error(error) };
  }
}
