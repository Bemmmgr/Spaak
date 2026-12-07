import { auth } from "@/auth";
import { Metadata } from "next";
import { deleteOrder } from "@/lib/actions/order.actions";
import { listOrdersForAdmin } from "@/lib/data/orders";
import DeleteDialog from "@/components/shared/delete-dialog";
import { formatCurrency, formatDateTime } from "@/lib/utils";

import Link from "next/link";
import OrderStatusBadge from "@/components/shared/order-status-badge";
import { getTranslations } from "next-intl/server";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/orders/status";
import { Button } from "@/components/ui/button";
import Pagination from "@/components/shared/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const TABS: OrderStatus[] = ["PAID", "SHIPPED", "DELIVERED", "PENDING_PAYMENT", "CANCELLED"];
const TAB_LABEL: Record<OrderStatus, string> = {
  PAID: "To ship",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  PENDING_PAYMENT: "Awaiting payment",
  CANCELLED: "Cancelled",
};

export const metadata: Metadata = {
  title: "Admin Orders",
};

// admin orders page
const AdminOrdersPage = async (props: {
  searchParams: Promise<{ page?: string; query?: string; status?: string }>;
}) => {
  const { page = "1", query: searchText, status: statusParam } = await props.searchParams;
  const status = (ORDER_STATUSES as readonly string[]).includes(statusParam ?? "") ? (statusParam as OrderStatus) : undefined;
  const session = await auth();

  if (session?.user?.role !== "admin")
    throw new Error("User is not authorized");

  const ts = await getTranslations("OrderStatus");
  const orders = await listOrdersForAdmin({
    query: searchText,
    status,
    page: Number(page) || 1,
  });
  const total = Object.values(orders.perStatus).reduce((a, b) => a + (b ?? 0), 0);
  const tabHref = (value?: OrderStatus) => {
    const params = new URLSearchParams();
    if (value) params.set("status", value);
    if (searchText) params.set("query", searchText);
    const query = params.toString();
    return `/admin/orders${query ? `?${query}` : ""}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="h2-bold">Orders</h1>
        {searchText && (
          <div>
            Filtered by <i>&quot;{searchText}&quot;</i>{" "}
            <Link href="/admin/orders">
              <Button variant="outline" size="sm">
                Remove Filter
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* The shipping queue first: paid orders, oldest at the top */}
      <nav className="flex flex-wrap gap-2" aria-label="Order status">
        {[undefined, ...TABS].map((value) => (
          <Button key={value ?? "all"} asChild size="sm" variant={status === value ? "default" : "outline"}>
            <Link href={tabHref(value)}>
              {value ? TAB_LABEL[value] : "All"} ({value ? (orders.perStatus[value] ?? 0) : total})
            </Link>
          </Button>
        ))}
      </nav>

      {orders.data.length === 0 ? (
        <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
          You have no orders.
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>DATE</TableHead>
              <TableHead>BUYER</TableHead>
              <TableHead className="text-right">TOTAL</TableHead>
              <TableHead className="text-center">STATUS</TableHead>
              <TableHead className="text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {orders.data.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-mono">{order.orderNumber}</TableCell>
                <TableCell>
                  {formatDateTime(order.createdAt).dateTime}
                </TableCell>
                <TableCell>{order.user.name}</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(order.totalPrice)}
                </TableCell>
                <TableCell className="text-center">
                  <OrderStatusBadge status={order.status} label={ts(order.status)} />
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/order/${order.id}`}>Details</Link>
                  </Button>

                  {/* Orders with money attached are kept for the books */}
                  {order.status === "CANCELLED" && !order.paidAt && (
                    <DeleteDialog id={order.id} action={deleteOrder} />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {orders.totalPages > 1 && (
        <Pagination page={Number(page) || 1} totalPages={orders?.totalPages} />
      )}
    </div>
  );
};

export default AdminOrdersPage;
