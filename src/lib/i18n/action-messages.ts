import "server-only";
import { getTranslations } from "next-intl/server";
import { AuthorizationError } from "@/lib/auth-guard";
import { PaymentMismatchError } from "@/lib/payments/mark-order-paid";
import { formatError } from "@/lib/utils";
import { WithdrawalError } from "@/lib/orders/withdrawal";
import { CouponError } from "@/lib/coupons";
import { ShopperError, translateMessage } from "./messages";

/**
 * Messages for Server Actions that shoppers call, in the language of the page
 * that called them. `error` turns any caught error into something to show.
 */
export async function shopperMessages() {
  const t = await getTranslations("Actions");
  const tv = await getTranslations("Validation");
  return {
    t,
    error(error: unknown): string {
      if (error instanceof ShopperError) return t(error.key, error.values);
      if (error instanceof WithdrawalError) return t(error.key);
      if (error instanceof CouponError) return t(error.key, error.values);
      if (error instanceof AuthorizationError) return t("signInRequired");
      if (error instanceof PaymentMismatchError) return t("paymentMismatch");
      const e = error as { name?: string; code?: string };
      if (e?.name === "PrismaClientKnownRequestError" && e.code === "P2002") return t("emailTaken");
      return formatError(error, (message) => translateMessage(message, tv));
    },
  };
}
