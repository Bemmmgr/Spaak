import { getTranslations } from "next-intl/server";
import ProductList from "@/components/shared/product/product-list";
import { getLatestProducts, getFeaturedProducts } from "@/lib/data/catalog";
import ProductCarousel from "@/components/shared/product/product-carousel";
import ViewAllProductsButton from "@/components/view-all-products-button";

export async function generateMetadata() {
  const t = await getTranslations("Home");
  return { title: t("title") };
}

const HomePage = async () => {
  const latestProducts = await getLatestProducts();
  const featuredPRoducts = await getFeaturedProducts();
  const t = await getTranslations("Home");

  return (
    <>
      {featuredPRoducts.length > 0 && (
        <ProductCarousel data={featuredPRoducts} />
      )}
      <ProductList data={latestProducts} limit={4} title={t("newest")} />
      <ViewAllProductsButton />
    </>
  );
};

export default HomePage;
