import ReviewList from "./review-list";
import { getProductReviews } from "@/lib/data/reviews";
import SalePrice from "@/components/shared/product/sale-price";
import { notFound } from "next/navigation";
import { getMyCart } from "@/lib/actions/cart.actions";
import { getProductBySlug } from "@/lib/data/catalog";

import { Card, CardContent } from "@/components/ui/card";
import VariantPicker from "@/components/shared/product/variant-picker";
import ProductPrice from "@/components/shared/product/product-price";
import { cardPrice, productDescription } from "@/lib/catalog";
import { getLocale, getTranslations } from "next-intl/server";
import { attributeName, attributeValue, categoryName } from "@/lib/i18n/catalog-terms";
import ProductImages from "@/components/shared/product/product-image";
import Rating from "@/components/shared/product/rating";
import Breadcrumbs, { type Crumb } from "@/components/shared/catalog/breadcrumbs";
import { Link } from "@/i18n/navigation";

// Product details page
const ProductDetailPage = async (props: {
  params: Promise<{ slug: string }>;
}) => {
  const { slug } = await props.params;

  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const reviews = await getProductReviews(product.id);
  const price = cardPrice(product);

  const cart = await getMyCart();
  const locale = await getLocale();
  const t = await getTranslations("Product");

  const { category } = product;
  const categoryHref = category.parent ? `/category/${category.parent.slug}/${category.slug}` : `/category/${category.slug}`;
  const crumbs: Crumb[] = [
    ...(category.parent ? [{ name: categoryName(category.parent.slug, category.parent.name, locale), href: `/category/${category.parent.slug}` }] : []),
    { name: categoryName(category.slug, category.name, locale), href: categoryHref },
    { name: product.name },
  ];

  return (
    <>
      <Breadcrumbs items={crumbs} />
      <section>
        <div className="grid grid-cols-1 md:grid-cols-5">
          {/* Images column */}
          <div className="col-span-2">
            <ProductImages images={product.images} />
          </div>
          <div className="col-span-2 p-5">
            <div className="flex flex-col gap-6">
              <p>
                {product.brand} ·{" "}
                <Link href={categoryHref} className="hover:underline">
                  {categoryName(category.slug, category.name, locale)}
                </Link>
              </p>
              <h1 className="h3-bold">{product.name}</h1>
              <a href="#reviews" className="flex items-center gap-2 hover:underline">
                <Rating value={Number(product.rating)} />
                <span className="text-sm">{t("reviews", { count: product.numReviews })}</span>
              </a>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {price.min !== price.max && <span>{t("from")}</span>}
                <ProductPrice
                  value={price.min}
                  className={price.wasPrice ? "text-destructive" : "w-24 rounded-full bg-green-100 text-green-700 px-5 py-2"}
                />
                {price.wasPrice && <SalePrice wasPrice={price.wasPrice} explain />}
              </div>
            </div>
            <div className="mt-10">
              <p className="font-semibold">{t("description")}</p>
              <p>{productDescription(product, locale)}</p>
            </div>
            {product.specs.length > 0 && (
              <div className="mt-6">
                <p className="font-semibold">{t("specifications")}</p>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
                  {Object.entries(
                    product.specs.reduce<Record<string, string[]>>((acc, spec) => {
                      (acc[spec.key] ??= []).push(spec.value);
                      return acc;
                    }, {}),
                  ).map(([key, values]) => (
                    <div key={key} className="contents">
                      <dt className="text-muted-foreground">{attributeName(key, locale)}</dt>
                      <dd>{values.map((value) => attributeValue(value, locale)).join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>

          {/* Action column */}
          <div>
            <Card>
              <CardContent className="p-4">
                {product.archivedAt ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    {t("archived")}
                  </p>
                ) : (
                  <VariantPicker product={product} cart={cart} />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section id="reviews" className="mt-10 scroll-mt-20 space-y-6">
        <h2 className="h2-bold">{t("reviewsTitle")}</h2>
        <ReviewList
          productId={product.id}
          productSlug={product.slug}
          rating={Number(product.rating)}
          numReviews={product.numReviews}
          data={reviews}
        />
      </section>
    </>
  );
};

export default ProductDetailPage;
