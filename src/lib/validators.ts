import { z } from "zod";
import { formatNumberWithDecimal } from "./utils";
import { PAYMENT_METHODS, USER_ROLES } from "./constants";

// scheme for inserting products
const currency = z
  .string()
  .refine(
    (value) => /^\d+(\.\d{2})?$/.test(formatNumberWithDecimal(Number(value))),
    "Price must have exactly two decimal places ",
  );

const optionalCoordinate = (min: number, max: number, label: string) =>
  z.preprocess(
    (value) => (value === "" || value == null ? undefined : value),
    z.coerce
      .number()
      .min(min, `${label} must be at least ${min}`)
      .max(max, `${label} must be at most ${max}`)
      .optional(),
  );

// A sellable version of a product. option1/option2 mean what the product's
// category says they mean (for example size and colour); "" when unused.
export const variantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(3, "SKU must be at least 3 characters"),
  option1: z.string().trim().default(""),
  option2: z.string().trim().default(""),
  // Empty means "use the product price"
  price: z.preprocess((value) => (value === "" || value == null ? null : value), currency.nullable()),
  stock: z.coerce.number().int("Stock must be a whole number").min(0, "Stock cannot be negative"),
});

export const specInputSchema = z.object({
  key: z.string().trim().min(1, "Spec name is required"),
  value: z.string().trim().min(1, "Spec value is required"),
});

export const insetProductsSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  slug: z.string().min(3, "Slug must be at least 3 characters"),
  categoryId: z.string().min(1, "Category is required"),
  brand: z.string().min(2, "Brand must be at least 2 characters"),
  description: z.string().min(3, "Description must be at least 3 characters"),
  images: z.array(z.string()).min(1, "Product must have at least one image"),
  isFeatured: z.boolean(),
  banner: z.string().nullable(),
  price: currency,
  variants: z
    .array(variantInputSchema)
    .min(1, "Add at least one variant")
    .refine(
      (variants) => new Set(variants.map((v) => `${v.option1}\u0000${v.option2}`)).size === variants.length,
      "Two variants have the same options",
    )
    .refine((variants) => new Set(variants.map((v) => v.sku)).size === variants.length, "SKUs must be unique"),
  specs: z.array(specInputSchema).default([]),
});

// schema for updating products
export const updateProductSchema = insetProductsSchema.extend({
  id: z.string().min(1, "Id is required"),
});

// sign in & sign out
// zod schema for signing users in
export const signInFormSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// zod schema for signing up a user - 040
export const signUpFormSchema = z
  .object({
    name: z.string().min(3, "Name must be at least 3 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z
      .string()
      .min(6, "Confirm password must be at least 6 characters"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords dont't match",
    path: ["confirmPassword"],
  });

// zod cart schema
export const cartItemSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  variantId: z.string().min(1, "Variant is required"),
  name: z.string().min(1, "Name is required"),
  // Chosen options for display, e.g. "28 x 1.50 / Black"
  variant: z.string().default(""),
  slug: z.string().min(1, "Slug is required"),
  quantity: z.number().int().nonnegative("Quantity must be a positive number"),
  image: z.string().min(1, "Image is required"),
  price: currency,
});

export const insertCartSchema = z.object({
  items: z.array(cartItemSchema),
  itemsPrice: currency,
  totalPrice: currency,
  shippingPrice: currency,
  taxPrice: currency,
  sessionCartId: z.string().min(1, "Session cart ID is required"),
  userId: z.string().optional().nullable(),
});

// schema for shipping address
export const shippingAddressSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "Name must be at least 3 characters")
    .max(50, "Name must be at most 50 characters"),
  streetAddress: z
    .string()
    .trim()
    .min(3, "Address must be at least 3 characters")
    .max(100, "Address must be at most 100 characters"),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(50, "City must be at most 50 characters"),
  postalCode: z
    .string()
    .trim()
    .min(3, "Postal code must be at least 3 characters")
    .max(20, "Postal code must be at most 20 characters"),
  country: z
    .string()
    .trim()
    .min(2, "Country must be at least 2 characters")
    .max(60, "Country must be at most 60 characters"),
  lat: optionalCoordinate(-90, 90, "Latitude"),
  lng: optionalCoordinate(-180, 180, "Longitude"),
});

// payment method: must be one of PAYMENT_METHODS; the error is attached to "type"
export const paymentMethodSchema = z
  .object({
    type: z.string().min(1, "Payment method is required"),
  })
  .refine((data) => PAYMENT_METHODS.includes(data.type), {
    path: ["type"],
    message: "Invaild payment method",
  });

// zod schema for inserting order
export const insertOrderSchema = z.object({
  userId: z.string().min(1, "User is required"),
  itemsPrice: currency,
  shippingPrice: currency,
  taxPrice: currency,
  totalPrice: currency,
  paymentMethod: z.string().refine((data) => PAYMENT_METHODS.includes(data), {
    message: "Invalid payment method",
  }),
  shippingAddress: shippingAddressSchema,
});

// zod schema for inserting an order item
export const insertOrderItemSchema = z.object({
  productId: z.string(),
  variantId: z.string(),
  variant: z.string(),
  sku: z.string(),
  slug: z.string(),
  image: z.string(),
  name: z.string(),
  price: currency,
  quantity: z.number(),
});

// payment result schema
export const paymentresultSchema = z.object({
  id: z.string(),
  status: z.string(),
  email_address: z.string(),
  pricePaid: z.string(),
});

// schema for update profile
export const updateProfileSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  email: z.string().min(3, "Email must be at least 3 characters"),
});

// schema to update users
export const updateUserSchema = updateProfileSchema.extend({
  id: z.string().min(1, "ID is required"),
  role: z.string().refine((role) => USER_ROLES.includes(role), "Unknown role"),
});

// review prisma schema, zod & type
// schema to insert reviews
export const insertReviewSchema = z.object({
  title: z.string().min(3, "Title must be atleast 3 characters"),
  description: z.string().min(3, "Description must be atleast 3 characters"),
  productId: z.string().min(1, "Product is required"),
  userId: z.string().min(1, "User is required"),
  rating: z.coerce
    .number()
    .int()
    .min(1, "Rating must be at least 1")
    .max(5, "Rating must be at most 5"),
});
