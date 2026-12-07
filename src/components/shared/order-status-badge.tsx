import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/lib/orders/status";
import { cn } from "@/lib/utils";

// Work waiting on the shop stands out (paid, to ship); finished states are quiet
const STYLE: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "border-dashed border-input bg-transparent text-muted-foreground",
  PAID: "bg-tag text-tag-foreground",
  SHIPPED: "bg-primary text-primary-foreground",
  DELIVERED: "bg-success/15 text-success",
  CANCELLED: "bg-secondary text-muted-foreground line-through",
};

/** The label comes from the caller: translated for shoppers, English in admin. */
const OrderStatusBadge = ({ status, label }: { status: OrderStatus; label: string }) => (
  <Badge variant="outline" className={cn("border-transparent", STYLE[status])}>
    {label}
  </Badge>
);

export default OrderStatusBadge;
