import type { Metadata } from "next";
import Link from "next/link";
import ProductVisual from "@/components/shared/product/product-visual";
import { formatId, formatCurrency } from "@/lib/utils";
import { deleteProduct } from "@/lib/actions/product.actions";
import { searchProducts } from "@/lib/data/catalog";
import { totalStock } from "@/lib/catalog";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Pagination from "@/components/shared/pagination";
import { AdminEmpty, AdminPageHeader, AdminPanel, SearchFilter } from "@/components/admin/admin-page";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import DeleteDialog from "@/components/shared/delete-dialog";
import ArchiveButton from "./archive-button";

// get products for admin page
export const metadata: Metadata = { title: "Admin Products" };

const AdminProductsPage = async (props: {
  searchParams: Promise<{
    page: string;
    query: string;
    category: string;
  }>;
}) => {
  const searchParams = await props.searchParams;

  const page = Number(searchParams.page) || 1;
  const searchText = searchParams.query || "";
  const category = searchParams.category || "";

  const products = await searchProducts({
    query: searchText,
    page,
    category,
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Products"
        description={searchText ? <SearchFilter text={searchText} clearHref="/admin/products" /> : "Catalogue, prices, stock and product details."}
        actions={
          <Button asChild>
            <Link href="/admin/products/create">Create product</Link>
          </Button>
        }
      />

      <AdminPanel>
          {products.data.length === 0 ? (
            <AdminEmpty>No products found.</AdminEmpty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>
                    ID
                  </TableHead>
                  <TableHead>
                    NAME
                  </TableHead>
                  <TableHead className="text-right">
                    PRICE
                  </TableHead>
                  <TableHead>
                    CATEGORY
                  </TableHead>
                  <TableHead className="text-center">
                    STOCK
                  </TableHead>
                  <TableHead className="text-center">
                    RATING
                  </TableHead>
                  <TableHead className="text-right">
                    ACTIONS
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.data.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {formatId(product.id)}
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="flex min-w-72 items-center gap-3">
                        <ProductVisual
                          src={product.images[0]}
                          alt=""
                          categorySlug={product.category.parent?.slug ?? product.category.slug}
                          sizes="48px"
                          className="size-12 shrink-0 rounded-lg"
                          iconClassName="size-5"
                        />
                        <div className="min-w-0">
                          <p className="font-medium leading-5">
                            {product.name}
                            {product.archivedAt && (
                              <Badge variant="outline" className="ml-2">
                                Archived
                              </Badge>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {product.brand}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(product.price)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{product.category.name}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={
                          totalStock(product) > 0 ? "secondary" : "destructive"
                        }
                      >
                        {totalStock(product)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center font-medium">
                      {product.rating.toString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/products/${product.id}`}>Edit</Link>
                      </Button>

                      <ArchiveButton id={product.id} archived={Boolean(product.archivedAt)} />

                      {/* Only products that were never ordered can be deleted */}
                      <DeleteDialog id={product.id} action={deleteProduct} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
      </AdminPanel>

      {products.totalPage > 1 && (
        <Pagination page={page} totalPages={products.totalPage} />
      )}
    </div>
  );
};

export default AdminProductsPage;
