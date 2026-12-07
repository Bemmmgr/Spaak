import { Metadata } from "next";
import Link from "next/link";
import { listWithdrawalsForAdmin } from "@/lib/data/orders";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Pagination from "@/components/shared/pagination";
import { AdminEmpty, AdminPageHeader, AdminPanel } from "@/components/admin/admin-page";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Admin Withdrawals",
};

const STATUS_LABEL = {
  REQUESTED: "Awaiting return",
  RECEIVED: "Received, refund pending",
  REFUNDED: "Refunded",
} as const;

// Returns to process: open ones first. Receiving and refunding happen on the
// order page.
const AdminWithdrawalsPage = async (props: { searchParams: Promise<{ page?: string }> }) => {
  const { page = "1" } = await props.searchParams;
  const withdrawals = await listWithdrawalsForAdmin({ page: Number(page) || 1 });

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Withdrawals" description={`${withdrawals.open} open: to receive or refund.`} />

      {withdrawals.data.length === 0 ? (
        <AdminPanel>
          <AdminEmpty>No withdrawals yet.</AdminEmpty>
        </AdminPanel>
      ) : (
        <AdminPanel>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NUMBER</TableHead>
              <TableHead>ORDER</TableHead>
              <TableHead>CUSTOMER</TableHead>
              <TableHead>DECLARED</TableHead>
              <TableHead className="text-right">REFUND</TableHead>
              <TableHead className="text-center">STATUS</TableHead>
              <TableHead className="text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {withdrawals.data.map((withdrawal) => (
              <TableRow key={withdrawal.id}>
                <TableCell className="font-mono">{withdrawal.number}</TableCell>
                <TableCell className="font-mono">{withdrawal.order.orderNumber}</TableCell>
                <TableCell>{withdrawal.name}</TableCell>
                <TableCell>{formatDateTime(withdrawal.requestedAt).dateTime}</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(Number(withdrawal.itemsAmount) + Number(withdrawal.shippingAmount))}
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant={withdrawal.status === "REFUNDED" ? "outline" : "secondary"}>
                    {STATUS_LABEL[withdrawal.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/order/${withdrawal.order.id}`}>Open order</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </AdminPanel>
      )}

      {withdrawals.totalPages > 1 && <Pagination page={Number(page) || 1} totalPages={withdrawals.totalPages} />}
    </div>
  );
};

export default AdminWithdrawalsPage;
