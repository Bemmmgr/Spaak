import { z } from "zod";
import { COUPON_TYPES, normalizeCode } from "./coupons";
import { formatNumberWithDecimal } from "./utils";
import { CARRIERS, PAYMENT_METHODS, USER_ROLES, WITHDRAWAL_REASONS } from "./constants";

// scheme for inserting products
const currency = z
  .string()
  .refine(
    (value) => /^\d+(\.\d{2})?$/.test(formatNumberWithDecimal(Number(value))),
    "Price must have exactly two decimal places ",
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
  email: z.string().email("Validation.emailInvalid"),
  password: z.string().min(6, "Validation.passwordMin"),
});

// zod schema for signing up a user - 040
export const signUpFormSchema = z
  .object({
    name: z.string().min(3, "Validation.nameMin"),
    email: z.string().email("Validation.emailInvalid"),
    password: z.string().min(6, "Validation.passwordMin"),
    confirmPassword: z.string().min(6, "Validation.passwordMin"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Validation.passwordsDiffer",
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
  // VAT rate the price includes; carts saved before rates were stored count as standard
  vatRate: z.number().int().default(21),
  // Reduced items are left out of coupon discounts; checkout works it out again
  onSale: z.boolean().optional(),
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
const DUTCH_POSTCODE = /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/;
const isNetherlands = (country: string) => ["nl", "nederland", "netherlands", "the netherlands"].includes(country.trim().toLowerCase());

export const shippingAddressSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, "Validation.nameMin")
      .max(50, "Validation.nameMax"),
    streetAddress: z
      .string()
      .trim()
      .min(3, "Validation.streetMin")
      .max(100, "Validation.streetMax"),
    city: z
      .string()
      .trim()
      .min(2, "Validation.cityMin")
      .max(50, "Validation.cityMax"),
    postalCode: z
      .string()
      .trim()
      .min(3, "Validation.postalCodeMin")
      .max(20, "Validation.postalCodeMax"),
    country: z
      .string()
      .trim()
      .min(2, "Validation.countryMin")
      .max(60, "Validation.countryMax"),
  })
  // A Dutch postcode is four digits and two letters; stored as "1234 AB"
  .superRefine((address, ctx) => {
    if (isNetherlands(address.country) && !DUTCH_POSTCODE.test(address.postalCode)) {
      ctx.addIssue({ code: "custom", path: ["postalCode"], message: "Validation.postalCodeNl" });
    }
  })
  .transform((address) =>
    isNetherlands(address.country)
      ? { ...address, postalCode: address.postalCode.replace(/\s+/g, "").toUpperCase().replace(/^(\d{4})/, "$1 ") }
      : address,
  );

// payment method: must be one of PAYMENT_METHODS; the error is attached to "type"
export const paymentMethodSchema = z
  .object({
    type: z.string().min(1, "Validation.paymentMethodRequired"),
  })
  .refine((data) => PAYMENT_METHODS.includes(data.type), {
    path: ["type"],
    message: "Validation.paymentMethodInvalid",
  });

// zod schema for inserting order
export const insertOrderSchema = z.object({
  orderNumber: z.string().regex(/^SPK-[0-9A-Z]{8}$/),
  userId: z.string().min(1, "User is required"),
  itemsPrice: currency,
  shippingPrice: currency,
  taxPrice: currency,
  totalPrice: currency,
  discountPrice: currency.default("0.00"),
  couponCode: z.string().nullable().default(null),
  paymentMethod: z.string().refine((data) => PAYMENT_METHODS.includes(data), {
    message: "Invalid payment method",
  }),
  shippingAddress: shippingAddressSchema,
});

// A discount code as an admin creates it
export const couponSchema = z
  .object({
    code: z
      .string()
      .transform(normalizeCode)
      .pipe(z.string().regex(/^[A-Z0-9-]{3,30}$/, "Code must be 3-30 letters, digits or hyphens")),
    type: z.enum(COUPON_TYPES),
    value: z.coerce.number().min(0),
    minSpend: z.coerce.number().min(0).default(0),
    startsAt: z.coerce.date().nullable().default(null),
    endsAt: z.coerce.date().nullable().default(null),
    maxUses: z.coerce.number().int().positive().nullable().default(null),
    oncePerCustomer: z.boolean().default(true),
  })
  .superRefine((coupon, ctx) => {
    if (coupon.type === "PERCENT" && (!Number.isInteger(coupon.value) || coupon.value < 1 || coupon.value > 100)) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "A percentage must be a whole number from 1 to 100" });
    }
    if (coupon.type === "FIXED" && coupon.value <= 0) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "An amount off must be more than 0" });
    }
    if (coupon.startsAt && coupon.endsAt && coupon.endsAt <= coupon.startsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "The end must be after the start" });
    }
  });

// The key the place-order form sends, so a repeated submit is recognised
export const checkoutKeySchema = z.uuid();

// Admin input when an order leaves the warehouse
export const shipOrderSchema = z.object({
  carrier: z.enum(CARRIERS),
  trackingNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{6,40}$/, "Tracking number must be 6-40 letters, digits or hyphens"),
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
  vatRate: z.number().int(),
  quantity: z.number(),
});

// payment result schema
export const paymentresultSchema = z.object({
  id: z.string(),
  status: z.string(),
  email_address: z.string(),
  pricePaid: z.string(),
  // PayPal capture, needed to refund it
  captureId: z.string().optional(),
});

// The withdrawal declaration (herroepingsverklaring). A signed-in customer is
// identified by the session; anyone else by order number and account email.
export const withdrawalSchema = z.object({
  orderNumber: z.string().trim().toUpperCase().regex(/^SPK-[0-9A-Z]{8}$/, "Validation.orderNumber"),
  email: z.email("Validation.emailInvalid"),
  name: z.string().trim().min(3, "Validation.nameMin"),
  reason: z.enum(WITHDRAWAL_REASONS).optional(),
  items: z.array(z.object({ variantId: z.string(), qty: z.number().int().min(0).max(1000) })).min(1),
});

// schema for update profile
export const updateProfileSchema = z.object({
  name: z.string().min(3, "Validation.nameMin"),
  email: z.string().email("Validation.emailInvalid"),
});

// schema to update users
export const updateUserSchema = updateProfileSchema.extend({
  id: z.string().min(1, "ID is required"),
  role: z.string().refine((role) => USER_ROLES.includes(role), "Unknown role"),
});

// review prisma schema, zod & type
// schema to insert reviews
export const insertReviewSchema = z.object({
  title: z.string().trim().min(3, "Validation.reviewTitleMin").max(80, "Validation.reviewTitleMax"),
  description: z.string().trim().min(3, "Validation.reviewTextMin").max(2000, "Validation.reviewTextMax"),
  productId: z.string().min(1, "Product is required"),
  userId: z.string().min(1, "User is required"),
  rating: z.coerce
    .number()
    .int()
    .min(1, "Validation.ratingRange")
    .max(5, "Validation.ratingRange"),
});
