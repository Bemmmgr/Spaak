import { z } from "zod";
import {
  insetProductsSchema,
  insertCartSchema,
  cartItemSchema,
  shippingAddressSchema,
  insertOrderSchema,
  insertOrderItemSchema,
  paymentresultSchema,
  insertReviewSchema,
} from "@/lib/validators";
import type { OrderStatus } from "@/lib/orders/status";

// What the admin product form sends
export type ProductInput = z.infer<typeof insetProductsSchema>;

export type ProductVariant = {
  id: string;
  sku: string;
  option1: string;
  option2: string;
  /** null: the product price applies */
  price: string | null;
  stock: number;
  position: number;
  /** Set while the variant is reduced: the lowest price of the 30 days before (Omnibus) */
  wasPrice?: string | null;
  saleSince?: string | null;
};

export type ProductSpec = { key: string; value: string };

export type CategoryRef = {
  id: string;
  slug: string;
  name: string;
  parentId: string | null;
  option1Label: string | null;
  option2Label: string | null;
  /** Set for subcategories */
  parent?: { slug: string; name: string } | null;
};

// A product as the catalogue reads it
export type Product = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  brand: string;
  description: string;
  images: string[];
  price: string;
  rating: string;
  numReviews: number;
  isFeatured: boolean;
  banner: string | null;
  createdAt: Date;
  category: CategoryRef;
  /** Set when the product was taken out of the shop */
  archivedAt?: string | null;
  variants: ProductVariant[];
  specs: ProductSpec[];
  /** Descriptions in other languages; English is in `description` */
  translations?: { locale: string; description: string }[];
};

// infer types of cart
export type Cart = z.infer<typeof insertCartSchema>;
export type CartItem = z.infer<typeof cartItemSchema>;
export type ShippingAddress = z.infer<typeof shippingAddressSchema>;

// infer types of order & orderItems
export type OrderItem = Omit<
  z.infer<typeof insertOrderItemSchema>,
  "quantity"
> & {
  orderId: string;
  qty: number;
};

export type Order = z.infer<typeof insertOrderSchema> & {
  id: string;
  createdAt: Date;
  status: OrderStatus;
  expiresAt: Date | null;
  paidAt: Date | null;
  carrier: string | null;
  trackingNumber: string | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  cancelledAt: Date | null;
  cancelReason: string | null;
  orderItems: OrderItem[];
  user: {
    name: string;
    email: string;
  };
  paymentResult: PaymentResult;
  withdrawals?: WithdrawalView[];
  refunds?: RefundView[];
};

// Withdrawals and refunds as the order page shows them (amounts as strings)
export type WithdrawalView = {
  id: string;
  number: string;
  status: "REQUESTED" | "RECEIVED" | "REFUNDED";
  requestedAt: Date | string;
  itemsAmount: string;
  shippingAmount: string;
  items: { variantId: string; qty: number; name: string; variant: string }[];
};

export type RefundView = {
  id: string;
  withdrawalId: string | null;
  amount: string;
  status: string;
  reason: string;
};

export type PaymentResult = z.infer<typeof paymentresultSchema>;

// review type
export type Review = z.infer<typeof insertReviewSchema> & {
  id: string;
  createdAt: Date;
  user?: { name: string };
};
