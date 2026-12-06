"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { applyCoupon, removeCoupon } from "@/lib/actions/coupon.actions";

// Add or remove the cart's discount code
const CouponForm = ({ code, problem }: { code: string | null; problem: string | null }) => {
  const t = useTranslations("Cart");
  const router = useRouter();
  const [value, setValue] = useState("");
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<{ success: boolean; message: string }>) =>
    startTransition(async () => {
      const response = await action();
      if (response.success) {
        toast.success(response.message);
        setValue("");
      } else {
        toast.error(response.message);
      }
      router.refresh();
    });

  if (code) {
    return (
      <div className="space-y-1 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span>
            {t("couponCode")} <span className="font-mono font-medium">{code}</span>
          </span>
          <Button variant="link" size="sm" className="h-auto px-0" disabled={isPending} onClick={() => run(removeCoupon)}>
            {t("couponRemove")}
          </Button>
        </div>
        {problem && (
          <p role="alert" className="text-destructive">
            {problem}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) run(() => applyCoupon({ code: value }));
      }}
    >
      <Label htmlFor="coupon" className="text-sm">
        {t("couponCode")}
      </Label>
      <div className="flex gap-2">
        <Input id="coupon" value={value} onChange={(event) => setValue(event.target.value)} autoComplete="off" className="rounded-full font-mono uppercase" />
        <Button type="submit" variant="outline" disabled={isPending || !value.trim()}>
          {t("couponApply")}
        </Button>
      </div>
    </form>
  );
};

export default CouponForm;
