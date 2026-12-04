"use client";

import { useTranslations } from "next-intl";

import { toast } from "sonner";
import { useTransition } from "react";
import { Cart } from "@/types";
import { Plus, Minus, Loader } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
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

  return existItem ? (
    <div>
      <Button type="button" variant="outline" onClick={handleRemoveFromCart} aria-label={t("decrease")}>
        {isPending ? (
          <Loader className="h-4 w-4 animate-spin" />
        ) : (
          <Minus className="h-4 w-4" />
        )}
      </Button>

      <span className="px-2">{existItem?.quantity}</span>

      <Button type="button" variant="outline" onClick={handleAddToCart} aria-label={t("increase")}>
        {isPending ? (
          <Loader className="h-4 w-4 animate-spin" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
      </Button>
    </div>
  ) : (
    <Button className="w-full" type="button" onClick={handleAddToCart}>
      {isPending ? (
        <Loader className="h-4 w-4 animate-spin" />
      ) : (
        <Plus className="h-4 w-4" />
      )}
      {t("addToCart")}
    </Button>
  );
};

export default AddToCart;
