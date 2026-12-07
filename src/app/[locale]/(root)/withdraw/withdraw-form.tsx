"use client";

import { useMemo, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { findWithdrawableOrder, submitWithdrawal } from "@/lib/actions/withdrawal.actions";
import { RETURN_ADDRESS, WITHDRAWAL_DAYS, WITHDRAWAL_REASONS } from "@/lib/constants";
import { variantLabelFor } from "@/lib/i18n/catalog-terms";
import { withdrawalAmounts, type WithdrawalLine } from "@/lib/orders/withdrawal";
import { formatCurrency, formatDateTime, type SiteLocale } from "@/lib/utils";

type FoundOrder = {
  id?: string;
  orderNumber: string;
  name: string;
  email: string;
  shippingPrice: string;
  orderItems: { variantId: string; qty: number; price: string; discount: string; name: string; variant: string }[];
  withdrawn: { variantId: string; qty: number }[];
  lines: WithdrawalLine[];
};

type OwnOrder = FoundOrder & { id: string; createdAt: string };

type Done = { number: string; total: string; needsReturn: boolean; refund: "issued" | "failed" | "after-return" };

// Two steps, as the law asks: the customer fills in the declaration, then
// confirms it with a separate "Confirm withdrawal" button. Nothing is sent
// before that button.
const WithdrawForm = ({
  signedIn,
  ownOrders,
  preselectedId,
}: {
  signedIn: boolean;
  ownOrders: OwnOrder[];
  preselectedId?: string;
}) => {
  const t = useTranslations("Withdraw");
  const locale = useLocale() as SiteLocale;
  const money = (amount: string) => formatCurrency(amount, locale);
  const [isPending, startTransition] = useTransition();

  const preselected = ownOrders.find((order) => order.id === preselectedId);
  const [order, setOrder] = useState<FoundOrder | null>(preselected ?? null);
  const [lookingUp, setLookingUp] = useState(!signedIn || ownOrders.length === 0);
  const [step, setStep] = useState<"choose" | "review" | "done">("choose");
  const [error, setError] = useState("");

  const [orderNumber, setOrderNumber] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [name, setName] = useState(preselected?.name ?? "");
  const [email, setEmail] = useState(preselected?.email ?? "");
  const [reason, setReason] = useState("");
  const [done, setDone] = useState<Done | null>(null);

  const pick = (found: FoundOrder) => {
    setOrder(found);
    setName(found.name);
    setEmail(found.email);
    setQty({});
    setStep("choose");
    setError("");
  };

  const selection = useMemo(
    () => Object.entries(qty).filter(([, n]) => n > 0).map(([variantId, n]) => ({ variantId, qty: n })),
    [qty],
  );

  // The same calculation the server makes, to show the refund before confirming
  const estimate = useMemo(() => {
    if (!order || selection.length === 0) return null;
    try {
      return withdrawalAmounts(
        {
          status: "PAID",
          deliveredAt: null,
          shippingPrice: order.shippingPrice,
          orderItems: order.orderItems,
          withdrawals: [{ items: order.withdrawn }],
        },
        selection,
      );
    } catch {
      return null;
    }
  }, [order, selection]);

  const lookup = () =>
    startTransition(async () => {
      setError("");
      const response = await findWithdrawableOrder({ orderNumber, email: lookupEmail });
      if (!response.success || !response.order) {
        setError(response.message);
        return;
      }
      pick(response.order);
      setLookingUp(false);
    });

  const confirm = () =>
    startTransition(async () => {
      if (!order) return;
      setError("");
      const response = await submitWithdrawal({
        orderNumber: order.orderNumber,
        email,
        name,
        reason: reason || undefined,
        items: selection,
      });
      if (!response.success || !response.result) {
        setError(response.message);
        return;
      }
      setDone(response.result);
      setStep("done");
    });

  const lineLabel = (line: WithdrawalLine) =>
    line.variant ? `${line.name} (${variantLabelFor(line.variant, locale)})` : line.name;

  if (step === "done" && done && order) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <h2 className="text-xl">{t("doneTitle")}</h2>
          <p>{t("doneNumber", { number: done.number, email })}</p>
          {done.needsReturn ? (
            <>
              <p>{t("doneReturn", { days: WITHDRAWAL_DAYS, amount: money(done.total) })}</p>
              <p className="font-medium">{RETURN_ADDRESS}</p>
            </>
          ) : done.refund === "issued" ? (
            <p>{t("doneRefunded", { amount: money(done.total) })}</p>
          ) : (
            <p>{t("doneRefundFailed", { amount: money(done.total), days: WITHDRAWAL_DAYS })}</p>
          )}
          {order.id && (
            <Button asChild variant="outline">
              <Link href={`/order/${order.id}`}>{t("reviewOrder", { order: order.orderNumber })}</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}

      {/* Which order: the customer's own, or found by number and email */}
      {!order && signedIn && ownOrders.length > 0 && (
        <Card>
          <CardContent className="space-y-3 p-6">
            <h2 className="text-lg">{t("yourOrders")}</h2>
            {ownOrders.map((own) => (
              <div key={own.id} className="flex items-center justify-between gap-4 border-t pt-3">
                <div>
                  <p className="font-mono">{own.orderNumber}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("orderedOn", { date: formatDateTime(own.createdAt, locale).dateOnly })}
                  </p>
                </div>
                <Button variant="outline" onClick={() => pick(own)}>
                  {t("choose")}
                </Button>
              </div>
            ))}
            {!lookingUp && (
              <Button variant="link" className="px-0" onClick={() => setLookingUp(true)}>
                {t("otherOrder")}
              </Button>
            )}
          </CardContent>
        </Card>
      )}
      {!order && signedIn && ownOrders.length === 0 && <p className="text-muted-foreground">{t("noOrders")}</p>}

      {!order && lookingUp && (
        <Card>
          <CardContent className="p-6">
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                lookup();
              }}
            >
              <h2 className="text-lg">{t("findTitle")}</h2>
              <div className="space-y-1">
                <Label htmlFor="orderNumber">{t("orderNumber")}</Label>
                <Input
                  id="orderNumber"
                  value={orderNumber}
                  onChange={(event) => setOrderNumber(event.target.value)}
                  placeholder="SPK-7KQ4M2XD"
                  aria-describedby="orderNumberHint"
                  required
                />
                <p id="orderNumberHint" className="text-xs text-muted-foreground">
                  {t("orderNumberHint")}
                </p>
              </div>
              <div className="space-y-1">
                <Label htmlFor="lookupEmail">{t("email")}</Label>
                <Input
                  id="lookupEmail"
                  type="email"
                  autoComplete="email"
                  value={lookupEmail}
                  onChange={(event) => setLookupEmail(event.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={isPending}>
                {isPending ? t("finding") : t("find")}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step 1: the declaration */}
      {order && step === "choose" && (
        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="text-lg">{t("itemsTitle", { order: order.orderNumber })}</h2>
            {order.lines.map((line) => (
              <div key={line.variantId} className="flex items-center justify-between gap-4 border-t pt-3">
                <div>
                  <p>{lineLabel(line)}</p>
                  <p className="text-sm text-muted-foreground">{money(line.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor={`qty-${line.variantId}`} className="text-sm text-muted-foreground">
                    {t("quantity")}
                  </Label>
                  <select
                    id={`qty-${line.variantId}`}
                    className="h-9 rounded-lg border border-input bg-card px-3"
                    value={qty[line.variantId] ?? 0}
                    onChange={(event) => setQty({ ...qty, [line.variantId]: Number(event.target.value) })}
                  >
                    {Array.from({ length: line.qty + 1 }, (_, n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}

            <div className="grid gap-3 border-t pt-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="name">{t("name")}</Label>
                <Input id="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="email">{t("confirmEmail")}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="reason">{t("reason")}</Label>
                <select
                  id="reason"
                  className="h-9 w-full rounded-lg border border-input bg-card px-3"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                >
                  <option value="">{t("reasonNone")}</option>
                  {WITHDRAWAL_REASONS.map((key) => (
                    <option key={key} value={key}>
                      {t(`reasons.${key}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              {(signedIn && ownOrders.length > 0) || lookingUp ? (
                <Button variant="outline" onClick={() => setOrder(null)}>
                  {t("back")}
                </Button>
              ) : null}
              <Button disabled={!estimate || name.trim().length < 3 || !email} onClick={() => setStep("review")}>
                {t("next")}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: check and confirm */}
      {order && step === "review" && estimate && (
        <Card>
          <CardContent className="space-y-3 p-6">
            <h2 className="text-lg">{t("reviewTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("reviewOrder", { order: order.orderNumber })}</p>
            <ul className="space-y-1">
              {estimate.lines.map((line) => (
                <li key={line.variantId}>
                  {line.qty} × {lineLabel(line)}
                </li>
              ))}
            </ul>
            <p className="text-sm">
              {name} · {email}
            </p>
            <p className="font-medium">{t("refundEstimate", { amount: money(estimate.total) })}</p>
            {estimate.full && Number(estimate.shippingAmount) > 0 && (
              <p className="text-sm text-muted-foreground">{t("shippingIncluded")}</p>
            )}
            <p className="text-sm text-muted-foreground">{t("returnCostsNote")}</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("choose")} disabled={isPending}>
                {t("back")}
              </Button>
              <Button onClick={confirm} disabled={isPending}>
                {isPending ? t("confirming") : t("confirm")}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default WithdrawForm;
