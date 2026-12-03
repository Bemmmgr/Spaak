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
    <div className="space-y-8 max-w-5xl mx-auto">
      <h1 className="h2-bold">Update Product</h1>

      <ProductForm type="Update" product={product} productId={product.id} categories={categories} />
    </div>
  );
};

export default AdminProductUpdatePage;
