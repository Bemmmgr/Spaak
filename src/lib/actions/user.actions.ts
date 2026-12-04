"use server";

import { shopperMessages } from "@/lib/i18n/action-messages";
import { ShopperError } from "@/lib/i18n/messages";

import z from "zod";
import { signIn, signOut } from "@/auth";
import {
  shippingAddressSchema,
  signInFormSchema,
  signUpFormSchema,
  paymentMethodSchema,
  updateUserSchema,
  updateProfileSchema,
} from "../validators";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { hashSync } from "bcrypt-ts-edge";
import { prisma } from "@/db/prisma";
import { formatError } from "../utils";
import { ShippingAddress } from "@/types";
import { revalidatePath } from "next/cache";
import { requireAdminUser, requireUser } from "../auth-guard";

// signIn & signOut actions
// Sign in user with credentials
export async function signInwithCredentials(
  prevState: unknown,
  formdata: FormData,
) {
  const m = await shopperMessages();
  try {
    const user = signInFormSchema.parse({
      email: formdata.get("email"),
      password: formdata.get("password"),
    });

    const callbackUrl = formdata.get("callbackUrl") as string;

    await signIn("credentials", {
      ...user,
      redirectTo: callbackUrl || "/",
    });

    return { success: true, message: m.t("signedIn") };
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    return { success: false, message: m.t("invalidCredentials") };
  }
}

// Sign user out
export async function signOutUser() {
  await signOut();
}

// sign up user action - 040
export async function signUpUser(prevState: unknown, formData: FormData) {
  const m = await shopperMessages();
  try {
    const user = signUpFormSchema.parse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
    });

    const plainPassword = user.password;
    const callbackUrl = formData.get("callbackUrl") as string;

    user.password = hashSync(user.password, 10);

    // add to database
    await prisma.user.create({
      data: {
        name: user.name,
        email: user.email,
        password: user.password,
      },
    });

    await signIn("credentials", {
      email: user.email,
      password: plainPassword,
      redirectTo: callbackUrl || "/",
    });

    return { success: true, message: m.t("registered") };
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    return { success: false, message: m.error(error) };
  }
}

// update user address
export async function updateUserAddress(data: ShippingAddress) {
  const m = await shopperMessages();
  try {
    const currentUser = await requireUser();

    const address = shippingAddressSchema.parse(data);

    await prisma.user.update({
      where: { id: currentUser.id },
      data: { address },
    });

    return {
      success: true,
      message: m.t("addressSaved"),
    };
  } catch (error) {
    return {
      success: false,
      message: m.error(error),
    };
  }
}

// payment method action - update user's payment method
export async function updateUserPaymentMethod(
  data: z.infer<typeof paymentMethodSchema>,
) {
  const m = await shopperMessages();
  try {
    const currentUser = await requireUser();

    const paymentMethod = paymentMethodSchema.parse(data);

    await prisma.user.update({
      where: { id: currentUser.id },
      data: { paymentMethod: paymentMethod.type },
    });

    return {
      success: true,
      message: m.t("paymentMethodSaved"),
    };
  } catch (error) {
    return {
      success: false,
      message: m.error(error),
    };
  }
}

// update user profile
export async function updateProfile(user: { name: string; email: string }) {
  const m = await shopperMessages();
  try {
    // Without this check an anonymous call used to rename the first user in
    // the table: findFirst({ where: { id: undefined } }) matches any row.
    const currentUser = await requireUser();
    const { name } = updateProfileSchema.parse(user);

    await prisma.user.update({
      where: { id: currentUser.id },
      data: { name },
    });

    return {
      success: true,
      message: m.t("profileUpdated"),
    };
  } catch (error) {
    return {
      success: false,
      message: m.error(error),
    };
  }
}

// Delete users
export async function deleteUser(id: string) {
  try {
    const admin = await requireAdminUser();
    if (id === admin.id) throw new Error("You cannot delete your own account");

    await prisma.user.delete({
      where: { id },
    });

    revalidatePath("/admin/users");

    return {
      success: true,
      message: "User deleted successfully",
    };
  } catch (error) {
    return {
      success: false,
      message: await formatError(error),
    };
  }
}

// update user action
export async function updateUser(user: z.infer<typeof updateUserSchema>) {
  try {
    const admin = await requireAdminUser();
    const { id, name, role } = updateUserSchema.parse(user);
    if (id === admin.id && role !== "admin") {
      throw new Error("You cannot remove your own admin role");
    }

    await prisma.user.update({
      where: { id },
      data: { name, role },
    });
    revalidatePath("/admin/users");

    return {
      success: true,
      message: "User updated successfully",
    };
  } catch (error) {
    return {
      success: false,
      message: await formatError(error),
    };
  }
}
