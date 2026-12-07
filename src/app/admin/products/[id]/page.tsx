import { AdminPageHeader, AdminPanel } from "@/components/admin/admin-page";
import NotFound from "@/app/not-found";
import ProductForm from "@/components/admin/product-form";
import { getProductById, listProductCategories } from "@/lib/data/catalog";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Update Product",
};

// Product update form
const AdminProductUpdatePage = async (props: {
  params: Promise<{
    id: string;
  }>;
}) => {
  const { id } = await props.params;
  const [product, categories] = await Promise.all([getProductById(id), listProductCategories()]);

  if (!product) return NotFound();

  return (
    <div className="max-w-5xl space-y-6">
      <AdminPageHeader title="Edit product" />

      <AdminPanel className="p-6">
        <ProductForm type="Update" product={product} productId={product.id} categories={categories} />
      </AdminPanel>
    </div>
  );
};

export default AdminProductUpdatePage;
