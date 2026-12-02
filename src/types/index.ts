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

// zod calidation & type inference
export type Product = z.infer<typeof insetProductsSchema> & {
  id: string;
  rating: string;
  numReviews: number;
  createdAt: Date;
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
  isPaid: boolean;
  paidAt: Date | null;
  isDelivered: boolean;
  deliveredAt: Date | null;
  orderItems: OrderItem[];
  user: {
    name: string;
    email: string;
  };
  paymentResult: PaymentResult;
};

export type PaymentResult = z.infer<typeof paymentresultSchema>;

// review type
export type Review = z.infer<typeof insertReviewSchema> & {
  id: string;
  createdAt: Date;
  user?: { name: string };
};
