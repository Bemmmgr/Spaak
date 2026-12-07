import { Metadata } from "next";
import Link from "next/link";
import { listLowStockForAdmin } from "@/lib/data/orders";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
      <h1 className="h2-bold">Low stock</h1>
      <p className="text-sm text-muted-foreground">Variants with {LOW_STOCK_THRESHOLD} or fewer left to sell.</p>

      {variants.length === 0 ? (
        <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">Everything is well stocked.</div>
      ) : (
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
                  {variant.stock === 0 ? <Badge variant="destructive">Sold out</Badge> : variant.stock}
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
      )}
    </div>
  );
};

export default AdminStockPage;
