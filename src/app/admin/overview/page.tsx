import { auth } from "@/auth";
import { Metadata } from "next";
import Link from "next/link";
import Charts from "./charts";
import { requireAdmin } from "@/lib/auth-guard";
import type { LucideIcon } from "lucide-react";
import { getOrderSummary } from "@/lib/data/orders";

import { BadgeEuro, Barcode, CreditCard, PackageX, Truck, Undo2, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

const StatCard = ({
  title,
  value,
  description,
  icon: Icon,
  attention = false,
}: {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  /** Work is waiting: the number turns brand red */
  attention?: boolean;
}) => (
  <Card className="h-full gap-3 py-5">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5">
      <CardTitle className="font-sans text-sm font-medium text-muted-foreground">{title}</CardTitle>
      <Icon aria-hidden className="size-5 text-muted-foreground" strokeWidth={1.75} />
    </CardHeader>
    <CardContent className="space-y-1 px-5">
      <div className={cn("tabular font-heading text-4xl leading-none font-bold", attention && "text-brand")}>{value}</div>
      <p className="text-xs text-muted-foreground">{description}</p>
    </CardContent>
  </Card>
);

// A work card is a link to the list where the work is done
const WorkCard = ({ href, ...card }: Parameters<typeof StatCard>[0] & { href: string }) => (
  <Link
    href={href}
    className="block rounded-2xl outline-none transition-shadow hover:ring-2 hover:ring-foreground/15 focus-visible:ring-2 focus-visible:ring-foreground"
  >
    <StatCard {...card} />
  </Link>
);

const AdminOverviewPage = async () => {
  await requireAdmin();
  const session = await auth();

  if (session?.user?.role !== "admin")
    throw new Error("User is not authorized");

  const summary = await getOrderSummary();
  const totalRevenue = summary.totalSales._sum.totalPrice?.toString() || "0";

  return (
    <div className="space-y-6">
      <h1 className="h2-bold">Dashboard</h1>

      {/* Work waiting for the shop comes first */}
      <section aria-label="Work to do" className="grid gap-4 md:grid-cols-3">
        <WorkCard
          href="/admin/orders?status=PAID"
          title="To ship"
          value={formatNumber(summary.toShip)}
          description="Paid orders waiting for a carrier"
          icon={Truck}
          attention={summary.toShip > 0}
        />
        <WorkCard
          href="/admin/withdrawals"
          title="Open returns"
          value={formatNumber(summary.openReturns)}
          description="Withdrawals to receive or refund"
          icon={Undo2}
          attention={summary.openReturns > 0}
        />
        <WorkCard
          href="/admin/stock"
          title="Low stock"
          value={formatNumber(summary.lowStock)}
          description="Variants with 5 or fewer left"
          icon={PackageX}
          attention={summary.lowStock > 0}
        />
      </section>

      <section aria-label="Shop figures" className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Revenue" value={formatCurrency(totalRevenue)} description="Paid orders, including VAT" icon={BadgeEuro} />
        <StatCard title="Sales" value={formatNumber(summary.ordersCount)} description="Paid orders" icon={CreditCard} />
        <StatCard title="Customers" value={formatNumber(summary.usersCount)} description="Customer accounts" icon={Users} />
        <StatCard title="Products" value={formatNumber(summary.productsCount)} description="Products available in the shop" icon={Barcode} />
      </section>

      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-2xl font-bold">Sales per month</CardTitle>
          </CardHeader>
          <CardContent className="min-h-80 pt-2">
            <Charts data={{ salesData: summary.salesData }} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-2xl font-bold">Recent sales</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs font-semibold text-muted-foreground">
                    Buyer
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-muted-foreground">
                    Date
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">
                    Total
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.latestSales.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">
                      {order?.user?.name ? order.user.name : "Deleted User"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(order.createdAt).dateOnly}
                    </TableCell>
                    <TableCell className="tabular text-right font-medium">
                      {formatCurrency(order.totalPrice)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/order/${order.id}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        Details
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminOverviewPage;
