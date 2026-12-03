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
    <>
      <h2 className="h2-bold">Create Product</h2>
      <div className="my-8">
        <ProductForm type="Create" categories={categories} />
      </div>
    </>
  );
};

export default CreateProductPage;
