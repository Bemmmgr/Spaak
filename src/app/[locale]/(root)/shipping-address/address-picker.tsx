"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowRight, Loader } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import AddressForm from "@/components/shared/address/address-form";
import AddressLines from "@/components/shared/address/address-lines";
import { setDefaultAddress } from "@/lib/actions/address.actions";
import { cn } from "@/lib/utils";
import type { ShippingAddress } from "@/types";

type SavedAddress = ShippingAddress & { id: string; isDefault: boolean };

// Checkout step 1: pick a saved address or add one. The choice becomes the
// default address, which the order copies.
const AddressPicker = ({ addresses }: { addresses: SavedAddress[] }) => {
  const t = useTranslations("Checkout");
  const tAccount = useTranslations("Account");
  const router = useRouter();
  const [selected, setSelected] = useState(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id);
  const [adding, setAdding] = useState(addresses.length === 0);
  const [isPending, startTransition] = useTransition();
  const next = () => router.push("/payment-method");

  const deliverHere = () =>
    startTransition(async () => {
      if (!selected) return;
      const response = await setDefaultAddress(selected);
      if (!response.success) {
        toast.error(response.message);
        return;
      }
      next();
    });

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="h2-bold mt-4">{t("shippingTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("shippingDescription")}</p>

      {addresses.length > 0 && !adding && (
        <>
          <fieldset className="space-y-2">
            <legend className="sr-only">{t("chooseAddress")}</legend>
            {addresses.map((address) => (
              <label
                key={address.id}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-2xl border bg-card p-4",
                  selected === address.id && "border-primary ring-1 ring-primary",
                )}
              >
                <input
                  type="radio"
                  name="address"
                  value={address.id}
                  checked={selected === address.id}
                  onChange={() => setSelected(address.id)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <AddressLines address={address} />
                </div>
                {address.isDefault && <Badge variant="secondary">{tAccount("defaultAddress")}</Badge>}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <Button onClick={deliverHere} disabled={isPending || !selected}>
              {isPending ? <Loader className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} {t("deliverHere")}
            </Button>
            <Button variant="outline" onClick={() => setAdding(true)}>
              {t("newAddress")}
            </Button>
          </div>
        </>
      )}

      {adding && (
        <AddressForm
          makeDefault
          submitLabel={t("continue")}
          onSaved={next}
          onCancel={addresses.length ? () => setAdding(false) : undefined}
        />
      )}
    </div>
  );
};

export default AddressPicker;
