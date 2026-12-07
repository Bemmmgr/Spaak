import { AdminPageHeader, AdminPanel } from "@/components/admin/admin-page";
import { Metadata } from "next";
import ProductForm from "@/components/admin/product-form";
import { listProductCategories } from "@/lib/data/catalog";

// create product page & form
export const metadata: Metadata = {
  title: "Create Product",
};

const CreateProductPage = async () => {
  const categories = await listProductCategories();

  return (
    <div className="max-w-5xl space-y-6">
      <AdminPageHeader title="New product" />
      <div>
        <AdminPanel className="p-6">
        <ProductForm type="Create" categories={categories} />
      </AdminPanel>
      </div>
    </div>
  );
};

export default CreateProductPage;
