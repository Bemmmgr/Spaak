import { Metadata } from "next";
import Link from "next/link";
import { listLowStockForAdmin } from "@/lib/data/orders";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminEmpty, AdminPageHeader, AdminPanel } from "@/components/admin/admin-page";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Admin Stock",
};

// Variants to reorder: sold out first, then the ones running low. Stock is
// what can still be sold; unpaid orders hold theirs for 30 minutes.
const AdminStockPage = async () => {
  const variants = await listLowStockForAdmin();

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Low stock" description={`Variants with ${LOW_STOCK_THRESHOLD} or fewer left to sell.`} />

      {variants.length === 0 ? (
        <AdminPanel>
          <AdminEmpty>Everything is well stocked.</AdminEmpty>
        </AdminPanel>
      ) : (
        <AdminPanel>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>PRODUCT</TableHead>
              <TableHead>OPTIONS</TableHead>
              <TableHead className="text-right">STOCK</TableHead>
              <TableHead className="text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {variants.map((variant) => (
              <TableRow key={variant.id}>
                <TableCell className="font-mono text-sm">{variant.sku}</TableCell>
                <TableCell>
                  {variant.product.brand} {variant.product.name}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {[variant.option1, variant.option2].filter(Boolean).join(" / ") || "–"}
                </TableCell>
                <TableCell className="text-right">
                  {variant.stock === 0 ? <Badge variant="outline" className="border-transparent bg-destructive/10 text-destructive">Sold out</Badge> : variant.stock}
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/admin/products/${variant.product.id}`}>Edit stock</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </AdminPanel>
      )}
    </div>
  );
};

export default AdminStockPage;
