"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCoupon, setCouponActive } from "@/lib/actions/coupon.actions";
import { COUPON_TYPES, type CouponType } from "@/lib/coupons";

const TYPE_LABEL: Record<CouponType, string> = {
  PERCENT: "Percentage off",
  FIXED: "Amount off (€)",
  FREE_SHIPPING: "Free shipping",
};

export const CouponActiveToggle = ({ id, active }: { id: string; active: boolean }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant={active ? "outline" : "secondary"}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const response = await setCouponActive(id, !active);
          if (response.success) toast.success(response.message);
          else toast.error(response.message);
          router.refresh();
        })
      }
    >
      {active ? "Deactivate" : "Activate"}
    </Button>
  );
};

const empty = { code: "", type: "PERCENT" as CouponType, value: "", minSpend: "0", startsAt: "", endsAt: "", maxUses: "", oncePerCustomer: true };

// Admin: create a discount code. Dates are whole days: the code works from
// the start of the first day to the end of the last.
const CouponAdminForm = () => {
  const router = useRouter();
  const [form, setForm] = useState(empty);
  const [isPending, startTransition] = useTransition();
  const set = (field: keyof typeof empty) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [field]: event.target.value });

  const submit = () =>
    startTransition(async () => {
      const response = await createCoupon({
        ...form,
        value: form.type === "FREE_SHIPPING" ? 0 : form.value,
        startsAt: form.startsAt ? `${form.startsAt}T00:00:00` : null,
        endsAt: form.endsAt ? `${form.endsAt}T23:59:59` : null,
        maxUses: form.maxUses || null,
      });
      if (!response.success) {
        toast.error(response.message);
        return;
      }
      toast.success(response.message);
      setForm(empty);
      router.refresh();
    });

  return (
    <Card>
      <CardContent className="p-6">
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <h2 className="text-xl sm:col-span-2">New coupon</h2>
          <div className="space-y-1">
            <Label htmlFor="code">Code</Label>
            <Input id="code" value={form.code} onChange={set("code")} placeholder="WELKOM10" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="type">Type</Label>
            <select id="type" className="h-9 w-full rounded-lg border border-input bg-card px-3" value={form.type} onChange={set("type")}>
              {COUPON_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TYPE_LABEL[type]}
                </option>
              ))}
            </select>
          </div>
          {form.type !== "FREE_SHIPPING" && (
            <div className="space-y-1">
              <Label htmlFor="value">{form.type === "PERCENT" ? "Percentage" : "Amount in euros"}</Label>
              <Input id="value" type="number" min="0" step={form.type === "PERCENT" ? "1" : "0.01"} value={form.value} onChange={set("value")} required />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="minSpend">Minimum spend (€, items not on sale)</Label>
            <Input id="minSpend" type="number" min="0" step="0.01" value={form.minSpend} onChange={set("minSpend")} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="startsAt">First day (optional)</Label>
            <Input id="startsAt" type="date" value={form.startsAt} onChange={set("startsAt")} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="endsAt">Last day (optional)</Label>
            <Input id="endsAt" type="date" value={form.endsAt} onChange={set("endsAt")} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="maxUses">Total uses (optional)</Label>
            <Input id="maxUses" type="number" min="1" step="1" value={form.maxUses} onChange={set("maxUses")} />
          </div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input
              type="checkbox"
              checked={form.oncePerCustomer}
              onChange={(event) => setForm({ ...form, oncePerCustomer: event.target.checked })}
            />
            Once per customer
          </label>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving…" : "Create coupon"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default CouponAdminForm;
