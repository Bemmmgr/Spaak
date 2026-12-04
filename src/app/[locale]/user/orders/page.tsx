import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Metadata } from "next";
import { listMyOrders } from "@/lib/data/orders";
import { formatCurrency, formatDateTime, type SiteLocale } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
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

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account");
  return { title: t("orders") };
}

const OrdersPage = async (props: {
  searchParams: Promise<{ page?: string }>;
}) => {
  const { page } = await props.searchParams;
  const currentPage = Number(page) || 1;

  const orders = await listMyOrders({
    page: currentPage,
  });
  const t = await getTranslations("Account");
  const to = await getTranslations("Order");
  const locale = (await getLocale()) as SiteLocale;

  return (
    <div className="space-y-4">
      <h2 className="h2-bold">{t("orders")}</h2>

      {orders.data.length === 0 ? (
        <div className="rounded-md border p-6 text-sm text-muted-foreground">
          {t("noOrders")}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("orderId")}</TableHead>
              <TableHead>{t("date")}</TableHead>
              <TableHead className="text-right">{t("total")}</TableHead>
              <TableHead className="text-center">{t("paid")}</TableHead>
              <TableHead className="text-center">{t("delivered")}</TableHead>
              <TableHead className="text-right"><span className="sr-only">{t("actions")}</span></TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {orders.data.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-mono">{order.orderNumber}</TableCell>
                <TableCell>
                  {formatDateTime(order.createdAt, locale).dateTime}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(order.totalPrice, locale)}
                </TableCell>
                <TableCell className="text-center">
                  {order.isPaid && order.paidAt ? (
                    <Badge variant="secondary">
                      {formatDateTime(order.paidAt, locale).dateOnly}
                    </Badge>
                  ) : (
                    <Badge variant="destructive">{to("notPaid")}</Badge>
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {order.isDelivered && order.deliveredAt ? (
                    <Badge variant="secondary">
                      {formatDateTime(order.deliveredAt, locale).dateOnly}
                    </Badge>
                  ) : (
                    <Badge variant="destructive">{to("notDelivered")}</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/order/${order.id}`}>{t("details")}</Link>
                  </Button>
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

export default OrdersPage;
