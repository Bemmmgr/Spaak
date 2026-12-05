"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { markWithdrawalReceived, refundLatePayment, retryWithdrawalRefund } from "@/lib/actions/withdrawal.actions";
import { RETURN_ADDRESS } from "@/lib/constants";
import { variantLabelFor } from "@/lib/i18n/catalog-terms";
import { canWithdraw, withdrawalDeadline } from "@/lib/orders/withdrawal";
import type { Order } from "@/types";
import { formatCurrency, formatDateTime, type SiteLocale } from "@/lib/utils";

type ActionResult = { success: boolean; message: string };

const AdminButton = ({ label, action }: { label: string; action: () => Promise<ActionResult> }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const response = await action();
          if (response.success) toast.success(response.message);
          else toast.error(response.message);
          router.refresh();
        })
      }
    >
      {label}
    </Button>
  );
};

type PanelOrder = Pick<
  Order,
  "id" | "status" | "deliveredAt" | "shippingPrice" | "orderItems" | "withdrawals" | "refunds" | "paidAt"
>;

/** The "Withdraw from contract here" button for the customer, while the right applies. */
export const WithdrawButton = ({ order }: { order: PanelOrder }) => {
  const t = useTranslations("Order");
  const tf = useTranslations("Footer");
  const locale = useLocale() as SiteLocale;
  const withdrawals = order.withdrawals ?? [];
  if (!canWithdraw({ ...order, withdrawals })) return null;

  return (
    <div className="space-y-1">
      <Button asChild variant="outline" className="w-full">
        <Link href={`/withdraw?order=${order.id}`}>{tf("withdraw")}</Link>
      </Button>
      {order.status === "DELIVERED" && order.deliveredAt && (
        <p className="text-xs text-muted-foreground">
          {t("withdrawUntil", { date: formatDateTime(withdrawalDeadline(order.deliveredAt), locale).dateOnly })}
        </p>
      )}
    </div>
  );
};

/** Withdrawals on this order, with the admin's return and refund buttons. */
export const WithdrawalsCard = ({ order, isAdmin }: { order: PanelOrder; isAdmin: boolean }) => {
  const t = useTranslations("Order");
  const locale = useLocale() as SiteLocale;
  const money = (amount: string | number) => formatCurrency(amount, locale);
  const withdrawals = order.withdrawals ?? [];
  const refunds = order.refunds ?? [];
  const lateRefund = refunds.find((refund) => refund.reason === "PAID_AFTER_CANCEL" && refund.status !== "FAILED");
  const showLatePayment = order.status === "CANCELLED" && order.paidAt && withdrawals.length === 0;

  if (withdrawals.length === 0 && !showLatePayment) return null;

  return (
    <Card className="border py-0">
      <CardContent className="space-y-4 p-4">
        <h2 className="text-xl">{t("withdrawalsTitle")}</h2>

        {withdrawals.map((withdrawal) => {
          const total = (Number(withdrawal.itemsAmount) + Number(withdrawal.shippingAmount)).toFixed(2);
          const refund = refunds.find((r) => r.withdrawalId === withdrawal.id && r.status !== "FAILED");
          return (
            <div key={withdrawal.id} className="space-y-2 border-t pt-3 text-sm first-of-type:border-t-0 first-of-type:pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono">
                  {t("withdrawalRequested", {
                    number: withdrawal.number,
                    date: formatDateTime(withdrawal.requestedAt, locale).dateTime,
                  })}
                </span>
                <Badge variant={withdrawal.status === "REFUNDED" ? "outline" : "secondary"}>
                  {t(`withdrawalStatus.${withdrawal.status}`)}
                </Badge>
              </div>
              <ul>
                {withdrawal.items.map((item) => (
                  <li key={item.variantId}>
                    {item.qty} × {item.name}
                    {item.variant ? ` (${variantLabelFor(item.variant, locale)})` : ""}
                  </li>
                ))}
              </ul>
              <p>{t("withdrawalAmount", { amount: money(total) })}</p>
              {refund && <p className="text-muted-foreground">{t(`refundStatus.${refund.status}`, { amount: money(refund.amount) })}</p>}
              {withdrawal.status === "REQUESTED" && !isAdmin && (
                <p className="text-muted-foreground">{t("returnTo", { address: RETURN_ADDRESS })}</p>
              )}
              {isAdmin && withdrawal.status === "REQUESTED" && (
                <AdminButton
                  label={t("markReceived", { amount: money(total) })}
                  action={() => markWithdrawalReceived(withdrawal.id)}
                />
              )}
              {isAdmin && withdrawal.status === "RECEIVED" && (
                <AdminButton label={t("retryRefund")} action={() => retryWithdrawalRefund(withdrawal.id)} />
              )}
            </div>
          );
        })}

        {showLatePayment && (
          <div className="space-y-2 text-sm">
            {lateRefund ? (
              <p>{t(`refundStatus.${lateRefund.status}`, { amount: money(lateRefund.amount) })}</p>
            ) : (
              isAdmin && <AdminButton label={t("refundLatePayment")} action={() => refundLatePayment(order.id)} />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
