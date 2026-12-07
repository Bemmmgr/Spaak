import { Metadata } from "next";
import { listCouponsForAdmin } from "@/lib/data/coupons";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { AdminPageHeader, AdminPanel } from "@/components/admin/admin-page";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import CouponAdminForm, { CouponActiveToggle } from "./coupon-admin-form";

export const metadata: Metadata = {
  title: "Admin Coupons",
};

const describe = (coupon: { type: string; value: { toString(): string } }) =>
  coupon.type === "PERCENT"
    ? `${Number(coupon.value.toString())}% off`
    : coupon.type === "FIXED"
      ? `${formatCurrency(coupon.value.toString())} off`
      : "Free shipping";

const AdminCouponsPage = async () => {
  const coupons = await listCouponsForAdmin();

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Coupons" description="Coupons never apply to items on sale." />

      <AdminPanel>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>CODE</TableHead>
            <TableHead>DISCOUNT</TableHead>
            <TableHead className="text-right">MIN. SPEND</TableHead>
            <TableHead>VALID</TableHead>
            <TableHead className="text-right">USED</TableHead>
            <TableHead>PER CUSTOMER</TableHead>
            <TableHead className="text-right">ACTIVE</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {coupons.map((coupon) => (
            <TableRow key={coupon.id}>
              <TableCell className="font-mono">{coupon.code}</TableCell>
              <TableCell>{describe(coupon)}</TableCell>
              <TableCell className="text-right">{formatCurrency(coupon.minSpend.toString())}</TableCell>
              <TableCell className="text-sm">
                {coupon.startsAt ? formatDateTime(coupon.startsAt).dateOnly : "Any time"} –{" "}
                {coupon.endsAt ? formatDateTime(coupon.endsAt).dateOnly : "no end"}
                {coupon.endsAt && coupon.endsAt < new Date() && (
                  <Badge variant="outline" className="ml-2">
                    Expired
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-right">
                {coupon.usedCount}
                {coupon.maxUses !== null && ` / ${coupon.maxUses}`}
              </TableCell>
              <TableCell>{coupon.oncePerCustomer ? "Once" : "Unlimited"}</TableCell>
              <TableCell className="text-right">
                <CouponActiveToggle id={coupon.id} active={coupon.active} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </AdminPanel>

      <CouponAdminForm />
    </div>
  );
};

export default AdminCouponsPage;
