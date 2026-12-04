"use client";

import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Check, Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createOrder } from "@/lib/actions/order.actions";

const PlaceOrderButton = ({ isPending }: { isPending: boolean }) => {
  const t = useTranslations("Checkout");
  return (
    <Button disabled={isPending} className="w-full">
      {isPending ? (
        <Loader className="w-4 h-4 animate-spin" />
      ) : (
        <Check className="w-4 h-4" />
      )}{" "}
      {/* EU consumer law: the order button must make clear that ordering means paying */}
      {t("placeOrder")}
    </Button>
  );
};

// place order form. The checkout key is made when the page renders, so a
// repeated submit of this page finds the order it already placed.
const PlaceOrderForm = ({ checkoutKey }: { checkoutKey: string }) => {
  const router = useRouter();
  const t = useTranslations("Checkout");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    startTransition(async () => {
      const response = await createOrder({ checkoutKey });

      if (!response.success) {
        toast.error(response.message || t("placeOrderFailed"));

        if (response.redirectTo) {
          router.push(response.redirectTo);
        }

        return;
      }

      toast.success(response.message);

      if (response.redirectTo) {
        router.push(response.redirectTo);
      }
    });
  };

  return (
    <form className="w-full" onSubmit={handleSubmit}>
      <PlaceOrderButton isPending={isPending} />
    </form>
  );
};

export default PlaceOrderForm;
