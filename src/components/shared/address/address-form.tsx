"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { z } from "zod";
import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { saveAddress } from "@/lib/actions/address.actions";
import { shippingAddressDefaultValues } from "@/lib/constants";
import { shippingAddressSchema } from "@/lib/validators";
import type { ShippingAddress } from "@/types";

type Values = z.input<typeof shippingAddressSchema>;

const FIELDS = [
  { name: "fullName", placeholder: "Anna de Vries", autoComplete: "name" },
  { name: "streetAddress", placeholder: "Oudegracht 12", autoComplete: "street-address" },
  { name: "postalCode", placeholder: "3511 AB", autoComplete: "postal-code" },
  { name: "city", placeholder: "Utrecht", autoComplete: "address-level2" },
  { name: "country", placeholder: "", autoComplete: "country-name" },
] as const;

/**
 * Adds or edits a saved address. Used in the account address book and at
 * checkout; `onSaved` gets the address id.
 */
const AddressForm = ({
  address,
  makeDefault = false,
  submitLabel,
  onSaved,
  onCancel,
}: {
  address?: ShippingAddress & { id?: string };
  makeDefault?: boolean;
  submitLabel: string;
  onSaved: (id: string) => void;
  onCancel?: () => void;
}) => {
  const t = useTranslations("Checkout");
  const ta = useTranslations("Account");
  const [isPending, startTransition] = useTransition();
  const form = useForm<Values, unknown, z.output<typeof shippingAddressSchema>>({
    resolver: zodResolver(shippingAddressSchema),
    defaultValues: { ...shippingAddressDefaultValues, country: t("countryPlaceholder"), ...(address ?? {}) },
  });

  const onSubmit: SubmitHandler<z.output<typeof shippingAddressSchema>> = (values) =>
    startTransition(async () => {
      const response = await saveAddress({ ...values, id: address?.id, makeDefault });
      if (!response.success || !response.id) {
        toast.error(response.message);
        return;
      }
      toast.success(response.message);
      onSaved(response.id);
    });

  return (
    <form method="post" className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      {FIELDS.map(({ name, placeholder, autoComplete }) => (
        <Controller
          key={name}
          name={name}
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={`address-${name}`}>{t(name)}</FieldLabel>
              <Input
                {...field}
                id={`address-${name}`}
                placeholder={placeholder || undefined}
                autoComplete={autoComplete}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      ))}
      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader className="h-4 w-4 animate-spin" />} {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
            {ta("cancel")}
          </Button>
        )}
      </div>
    </form>
  );
};

export default AddressForm;
