"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cancelOrder, deliverOrder, shipOrder } from "@/lib/actions/order.actions";
import { CARRIERS } from "@/lib/constants";

type ActionResult = { success: boolean; message: string };

/** Runs a Server Action, shows its message and reloads the order on success. */
function useOrderAction() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<ActionResult>, onSuccess?: () => void) =>
    startTransition(async () => {
      const response = await action();
      if (!response.success) {
        toast.error(response.message);
        return;
      }
      toast.success(response.message);
      onSuccess?.();
      router.refresh();
    });

  return { isPending, run };
}

// The customer (or an admin) cancels an unpaid order
export const CancelOrderButton = ({ orderId }: { orderId: string }) => {
  const t = useTranslations("Order");
  const [open, setOpen] = useState(false);
  const { isPending, run } = useOrderAction();

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" className="w-full">
          {t("cancelOrder")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("cancelTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{t("cancelBody")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("keepOrder")}</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={() => run(() => cancelOrder(orderId), () => setOpen(false))}
          >
            {isPending ? t("cancelling") : t("cancelOrder")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

// Admin: hand a paid order to the carrier
export const ShipOrderForm = ({ orderId }: { orderId: string }) => {
  const t = useTranslations("Order");
  const [carrier, setCarrier] = useState<string>(CARRIERS[0]);
  const [trackingNumber, setTrackingNumber] = useState("");
  const { isPending, run } = useOrderAction();

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => shipOrder(orderId, { carrier, trackingNumber }));
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="carrier">{t("carrier")}</Label>
        <Select value={carrier} onValueChange={setCarrier}>
          <SelectTrigger id="carrier" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CARRIERS.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="trackingNumber">{t("trackingNumber")}</Label>
        <Input
          id="trackingNumber"
          value={trackingNumber}
          onChange={(event) => setTrackingNumber(event.target.value)}
          autoComplete="off"
          required
        />
      </div>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? t("processing") : t("markShipped")}
      </Button>
    </form>
  );
};

// Admin: the carrier delivered a shipped order
export const MarkAsDeliveredButton = ({ orderId }: { orderId: string }) => {
  const t = useTranslations("Order");
  const { isPending, run } = useOrderAction();

  return (
    <Button type="button" className="w-full" disabled={isPending} onClick={() => run(() => deliverOrder(orderId))}>
      {isPending ? t("processing") : t("markDelivered")}
    </Button>
  );
};
