"use client";

import { useTranslations } from "next-intl";

import { toast } from "sonner";
import { useTransition } from "react";
import { ShippingAddress } from "@/types";
import { useRouter } from "@/i18n/navigation";
import { shippingAddressSchema } from "@/lib/validators";
import { updateUserAddress } from "@/lib/actions/user.actions";

import { z } from "zod";
import { useForm, Controller, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { shippingAddressDefaultValues } from "@/lib/constants";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader } from "lucide-react";

// Shipping address & form
const ShippingAddressForm = ({ address }: { address?: ShippingAddress }) => {
  const router = useRouter();
  const t = useTranslations("Checkout");
  const defaultValues = {
    ...shippingAddressDefaultValues,
    ...(address || {}),
  } satisfies z.input<typeof shippingAddressSchema>;

  const form = useForm<
    z.input<typeof shippingAddressSchema>,
    unknown,
    z.output<typeof shippingAddressSchema>
  >({
    resolver: zodResolver(shippingAddressSchema),
    defaultValues,
  });

  const [isPending, startTransition] = useTransition();

  const onSubmit: SubmitHandler<z.infer<typeof shippingAddressSchema>> = async (
    values,
  ) => {
    startTransition(async () => {
      const response = await updateUserAddress(values);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      router.push("/payment-method");
    });
  };

  return (
    <>
      <div className="max-w-md mx-auto space-y-4">
        <h1 className="h2-bold mt-4">{t("shippingTitle")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("shippingDescription")}
        </p>

        <form
          method="post"
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <div className="flex flex-col md:flex-col gap-5">
            <Controller
              name="fullName"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="fullName">{t("fullName")}</FieldLabel>
                  <Input
                    {...field}
                    id="fullName"
                    placeholder="Anna de Vries"
                    autoComplete="name"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="streetAddress"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="streetAddress">{t("streetAddress")}</FieldLabel>
                  <Input
                    {...field}
                    id="streetAddress"
                    placeholder="Oudegracht 12"
                    autoComplete="street-address"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="city"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="city">{t("city")}</FieldLabel>
                  <Input
                    {...field}
                    id="city"
                    placeholder="Utrecht"
                    autoComplete="address-level2"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="postalCode"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="postalCode">{t("postalCode")}</FieldLabel>
                  <Input
                    {...field}
                    id="postalCode"
                    placeholder="3511 AB"
                    autoComplete="postal-code"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="country"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="country">{t("country")}</FieldLabel>
                  <Input
                    {...field}
                    id="country"
                    placeholder={t("countryPlaceholder")}
                    autoComplete="country-name"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <Loader className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}{" "}
              {t("continue")}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
};

export default ShippingAddressForm;
