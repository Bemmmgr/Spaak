"use client";

import { useTranslations } from "next-intl";

import { toast } from "sonner";
import { useTransition } from "react";
import { Cart } from "@/types";
import { Plus, Minus, Loader } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { addItemToCart, removeItemFromCart } from "@/lib/actions/cart.actions";

// Add to cart component: works on one variant of a product
const AddToCart = ({ cart, variantId }: { cart?: Cart; variantId: string }) => {
  const router = useRouter();
  const t = useTranslations("Product");

  const [isPending, startTransition] = useTransition();

  const handleAddToCart = async () => {
    startTransition(async () => {
      const response = await addItemToCart({ variantId, quantity: 1 });

      if (!response.success) {
        toast.error(response.message || t("addFailed"));
        return;
      }

      // success
      toast.success(response.message, {
        action: {
          label: t("goToCart"),
          onClick: () => router.push("/cart"),
        },
      });
    });
  };

  const handleRemoveFromCart = async () => {
    startTransition(async () => {
      const response = await removeItemFromCart(variantId);

      if (!response.success) {
        toast.error(response.message || t("removeFailed"));
        return;
      }

      toast.success(response.message);
    });
  };

  const existItem = cart && cart.items.find((x) => x.variantId === variantId);

  const spinner = <Loader className="size-4 animate-spin" />;

  return existItem ? (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center rounded-full border border-input bg-card">
        <Button type="button" variant="ghost" size="icon-lg" onClick={handleRemoveFromCart} aria-label={t("decrease")}>
          {isPending ? spinner : <Minus />}
        </Button>
        <span className="tabular min-w-6 text-center" aria-live="polite">
          {existItem.quantity}
        </span>
        <Button type="button" variant="ghost" size="icon-lg" onClick={handleAddToCart} aria-label={t("increase")}>
          {isPending ? spinner : <Plus />}
        </Button>
      </div>
      <Button asChild size="lg" variant="outline" className="flex-1">
        <Link href="/cart">{t("goToCart")}</Link>
      </Button>
    </div>
  ) : (
    <Button className="w-full" size="lg" type="button" onClick={handleAddToCart} disabled={isPending}>
      {isPending && spinner}
      {t("addToCart")}
    </Button>
  );
};

export default AddToCart;
