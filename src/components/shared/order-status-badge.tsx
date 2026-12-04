import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/lib/orders/status";

// Waiting on someone is highlighted; finished states are quiet
const VARIANT: Record<OrderStatus, "default" | "secondary" | "destructive" | "outline"> = {
  PENDING_PAYMENT: "destructive",
  PAID: "default",
  SHIPPED: "secondary",
  DELIVERED: "outline",
  CANCELLED: "outline",
};

/** The label comes from the caller: translated for shoppers, English in admin. */
const OrderStatusBadge = ({ status, label }: { status: OrderStatus; label: string }) => (
  <Badge variant={VARIANT[status]} className={status === "CANCELLED" ? "text-muted-foreground line-through" : undefined}>
    {label}
  </Badge>
);

export default OrderStatusBadge;
