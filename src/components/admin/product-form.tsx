"use client";

import z from "zod";
import { Product } from "@/types";
import { ControllerRenderProps, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { productDefaultValues } from "@/lib/constants";
import { insetProductsSchema, updateProductSchema } from "@/lib/validators";
import { createProduct, updateProduct } from "@/lib/actions/product.actions";
import { UploadButton } from "@/lib/uploadthing";
import Image from "next/image";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import slugify from "slugify";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Textarea } from "../ui/textarea";
import { Checkbox } from "../ui/checkbox";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { optionName } from "@/lib/catalog";
import { Trash2 } from "lucide-react";

export type ProductFormCategory = {
  id: string;
  label: string;
  option1Label: string | null;
  option2Label: string | null;
};

/** The stored product as form values. */
function toFormValues(product: Product) {
  return {
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId,
    brand: product.brand,
    description: product.description,
    images: product.images,
    isFeatured: product.isFeatured,
    banner: product.banner,
    price: product.price,
    variants: product.variants.map(({ id, sku, option1, option2, price, stock }) => ({ id, sku, option1, option2, price, stock })),
    specs: product.specs,
  };
}

const ProductForm = ({
  type,
  product,
  productId,
  categories,
}: {
  type: "Create" | "Update";
  product?: Product;
  productId?: string;
  categories: ProductFormCategory[];
}) => {
  const router = useRouter();

  // Form values before validation, and after (coerced numbers, defaults)
  type ProductFormInput = z.input<typeof insetProductsSchema>;
  type ProductFormOutput = z.output<typeof insetProductsSchema>;
  type ProductUpdateOutput = z.output<typeof updateProductSchema>;

  const form = useForm<ProductFormInput, undefined, ProductFormOutput>({
    resolver: zodResolver(insetProductsSchema),
    defaultValues:
      product && type === "Update" ? toFormValues(product) : productDefaultValues,
  });

  const variantFields = useFieldArray({ control: form.control, name: "variants" });
  const specFields = useFieldArray({ control: form.control, name: "specs" });
  const categoryId = useWatch({ control: form.control, name: "categoryId" });
  const category = categories.find((c) => c.id === categoryId);

  const images = useWatch({ control: form.control, name: "images" }) || [];
  const isFeatured = useWatch({ control: form.control, name: "isFeatured" });
  const banner = useWatch({ control: form.control, name: "banner" });

  // create product form submission
  const onSubmit = async (values: ProductFormOutput) => {
    if (type === "Create") {
      const response = await createProduct(values);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success(response.message);
      router.push("/admin/products");
    }

    if (type === "Update") {
      if (!productId) {
        toast.error("Product ID is missing");
        router.push("/admin/products");
        return;
      }

      const response = await updateProduct({
        ...values,
        id: productId,
      } satisfies ProductUpdateOutput);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success(response.message);
      router.push("/admin/products");
    }
  };

  return (
    <Form {...form}>
      <form
        method="POST"
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-8"
      >
        <div className="flex flex-col md:flex-row gap-5">
          {/* name */}
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input placeholder="Enter product name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* slug */}
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Slug</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input placeholder="Enter slug" {...field} />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="mt-2"
                      onClick={() => {
                        form.setValue(
                          "slug",
                          slugify(form.getValues("name"), { lower: true }),
                        );
                      }}
                    >
                      Generate
                    </Button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex flex-col md:flex-row gap-5">
          {/* category: decides what the variant options mean */}
          <FormField
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Category</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose a category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* brand */}
          <FormField
            control={form.control}
            name="brand"
            render={({
              field,
            }: {
              field: ControllerRenderProps<ProductFormInput, "brand">;
            }) => (
              <FormItem className="w-full">
                <FormLabel>Brand</FormLabel>
                <FormControl>
                  <Input placeholder="Enter brand" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex flex-col md:flex-row gap-5">
          {/* price */}
          <FormField
            control={form.control}
            name="price"
            render={({
              field,
            }: {
              field: ControllerRenderProps<ProductFormInput, "price">;
            }) => (
              <FormItem className="w-full">
                <FormLabel>Price</FormLabel>
                <FormControl>
                  <Input placeholder="Price for variants without their own" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* variants */}
        <Card className="py-0">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Variants</p>
                <p className="text-sm text-muted-foreground">
                  {category
                    ? [category.option1Label, category.option2Label].filter(Boolean).map(optionName).join(" and ") ||
                      "This category has no options: one variant per product"
                    : "Choose a category first"}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!category?.option1Label}
                onClick={() => variantFields.append({ sku: "", option1: "", option2: "", price: null, stock: 0 })}
              >
                Add variant
              </Button>
            </div>
            {variantFields.fields.map((variant, index) => (
              <div key={variant.id} className="grid grid-cols-2 gap-3 md:grid-cols-[1fr_1fr_1fr_120px_100px_auto] md:items-end">
                <FormField
                  control={form.control}
                  name={`variants.${index}.sku`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SKU</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {(["option1", "option2"] as const).map((slot) => {
                  const label = slot === "option1" ? category?.option1Label : category?.option2Label;
                  return label ? (
                    <FormField
                      key={slot}
                      control={form.control}
                      name={`variants.${index}.${slot}`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{optionName(label)}</FormLabel>
                          <FormControl>
                            <Input {...field} value={field.value ?? ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ) : (
                    <div key={slot} className="hidden md:block" />
                  );
                })}
                <FormField
                  control={form.control}
                  name={`variants.${index}.price`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Product price"
                          value={(field.value as string | null) ?? ""}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`variants.${index}.stock`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stock</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          value={field.value as number}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove variant ${index + 1}`}
                  disabled={variantFields.fields.length === 1}
                  onClick={() => variantFields.remove(index)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
            {form.formState.errors.variants?.root?.message && (
              <p className="text-sm text-destructive">{form.formState.errors.variants.root.message}</p>
            )}
            {form.formState.errors.variants?.message && (
              <p className="text-sm text-destructive">{form.formState.errors.variants.message}</p>
            )}
          </CardContent>
        </Card>

        {/* specs */}
        <Card className="py-0">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Specifications</p>
                <p className="text-sm text-muted-foreground">Used for filters, e.g. valve: Presta</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => specFields.append({ key: "", value: "" })}>
                Add spec
              </Button>
            </div>
            {specFields.fields.map((spec, index) => (
              <div key={spec.id} className="grid grid-cols-[1fr_1fr_auto] items-end gap-3">
                <FormField
                  control={form.control}
                  name={`specs.${index}.key`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`specs.${index}.value`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Value</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove spec ${index + 1}`} onClick={() => specFields.remove(index)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="upload-field flex flex-col md:flex-row gap-5">
          {/* images */}
          <FormField
            control={form.control}
            name="images"
            render={() => (
              <FormItem className="w-full">
                <FormLabel>Images</FormLabel>
                <Card className="py-0">
                  <CardContent className="space-y-4 p-4">
                    {images.length > 0 && (
                      <div className="flex flex-wrap gap-3">
                        {images.map((image: string) => (
                          <Image
                            key={image}
                            src={image}
                            alt="product image"
                            className="w-20 h-20 object-cover object-center rounded-sm"
                            width={100}
                            height={100}
                          />
                        ))}
                      </div>
                    )}
                    <FormControl>
                      <UploadButton
                        endpoint="imageUploader"
                        onClientUploadComplete={(res: { url: string }[]) => {
                          if (!res?.[0]) return;

                          form.setValue("images", [...images, res[0].url], {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                        }}
                        onUploadError={(error: Error) => {
                          toast.error(`ERROR! ${error.message}`);
                        }}
                      />
                    </FormControl>
                  </CardContent>
                </Card>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="upload-field">
          {/* isFeatured */}
          <Card className="py-0">
            <CardContent className="space-y-4 p-4">
              <FormField
                control={form.control}
                name="isFeatured"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-3">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="m-0">Is Featured?</FormLabel>
                  </FormItem>
                )}
              />

              {isFeatured && banner && (
                <Image
                  src={banner}
                  alt="banner image"
                  className="h-40 w-full rounded-md border object-cover"
                  width={1920}
                  height={680}
                />
              )}

              {isFeatured && !banner && (
                <UploadButton
                  endpoint="imageUploader"
                  onClientUploadComplete={(res) => {
                    if (!res?.[0]) return;

                    form.setValue("banner", res[0].ufsUrl, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  }}
                  onUploadError={(error: Error) => {
                    toast.error(`ERROR! ${error.message}`);
                  }}
                />
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          {/* description */}
          <FormField
            control={form.control}
            name="description"
            render={({
              field,
            }: {
              field: ControllerRenderProps<ProductFormInput, "description">;
            }) => (
              <FormItem className="w-full">
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Enter product description"
                    className="resize-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div>
          {/* submit */}
          <Button
            type="submit"
            size="lg"
            disabled={form.formState.isSubmitting}
            className="w-full"
          >
            {form.formState.isSubmitting ? "Submitting..." : `${type} Product`}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default ProductForm;
