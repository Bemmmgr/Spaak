"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import AddressForm from "@/components/shared/address/address-form";
import AddressLines from "@/components/shared/address/address-lines";
import { deleteAddress, setDefaultAddress } from "@/lib/actions/address.actions";
import { MAX_ADDRESSES } from "@/lib/constants";
import type { ShippingAddress } from "@/types";

type SavedAddress = ShippingAddress & { id: string; isDefault: boolean };

// The account's address book: add, edit, delete, choose the default
const AddressBook = ({ addresses }: { addresses: SavedAddress[] }) => {
  const t = useTranslations("Account");
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(addresses.length ? null : "new");
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<{ success: boolean; message: string }>) =>
    startTransition(async () => {
      const response = await action();
      if (response.success) toast.success(response.message);
      else toast.error(response.message);
      router.refresh();
    });

  const done = () => {
    setEditing(null);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {addresses.length === 0 && editing !== "new" && <p className="text-muted-foreground">{t("noAddresses")}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {addresses.map((address) => (
          <Card key={address.id}>
            <CardContent className="space-y-3 p-4">
              {editing === address.id ? (
                <AddressForm address={address} submitLabel={t("saveAddress")} onSaved={done} onCancel={() => setEditing(null)} />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <AddressLines address={address} />
                    {address.isDefault && <Badge variant="secondary">{t("defaultAddress")}</Badge>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditing(address.id)}>
                      {t("editAddress")}
                    </Button>
                    {!address.isDefault && (
                      <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => setDefaultAddress(address.id))}>
                        {t("makeDefault")}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" disabled={isPending} onClick={() => run(() => deleteAddress(address.id))}>
                      {t("deleteAddress")}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {editing === "new" ? (
        <Card>
          <CardContent className="p-4">
            <AddressForm
              submitLabel={t("saveAddress")}
              onSaved={done}
              onCancel={addresses.length ? () => setEditing(null) : undefined}
            />
          </CardContent>
        </Card>
      ) : (
        addresses.length < MAX_ADDRESSES && (
          <Button variant="outline" onClick={() => setEditing("new")}>
            {t("addAddress")}
          </Button>
        )
      )}
    </div>
  );
};

export default AddressBook;
