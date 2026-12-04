import { auth } from "@/auth";
import ReviewList from "./review-list";
import { notFound } from "next/navigation";
import { getMyCart } from "@/lib/actions/cart.actions";
import { getProductBySlug } from "@/lib/data/catalog";

import { Card, CardContent } from "@/components/ui/card";
import VariantPicker from "@/components/shared/product/variant-picker";
import ProductPrice from "@/components/shared/product/product-price";
import { optionName, priceRange } from "@/lib/catalog";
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

  const session = await auth();
  const userId = session?.user?.id;

  const cart = await getMyCart();

  const { category } = product;
  const categoryHref = category.parent ? `/category/${category.parent.slug}/${category.slug}` : `/category/${category.slug}`;
  const crumbs: Crumb[] = [
    ...(category.parent ? [{ name: category.parent.name, href: `/category/${category.parent.slug}` }] : []),
    { name: category.name, href: categoryHref },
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
                  {category.name}
                </Link>
              </p>
              <h1 className="h3-bold">{product.name}</h1>
              <Rating value={Number(product.rating)} />
              <p>{product.numReviews} reviews </p>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {priceRange(product).min !== priceRange(product).max && <span>From</span>}
                <ProductPrice
                  value={priceRange(product).min}
                  className="w-24 rounded-full bg-green-100 text-green-700 px-5 py-2"
                />
              </div>
            </div>
            <div className="mt-10">
              <p className="font-semibold">Description</p>
              <p>{product.description}</p>
            </div>
            {product.specs.length > 0 && (
              <div className="mt-6">
                <p className="font-semibold">Specifications</p>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
                  {Object.entries(
                    product.specs.reduce<Record<string, string[]>>((acc, spec) => {
                      (acc[spec.key] ??= []).push(spec.value);
                      return acc;
                    }, {}),
                  ).map(([key, values]) => (
                    <div key={key} className="contents">
                      <dt className="text-muted-foreground">{optionName(key)}</dt>
                      <dd>{values.join(", ")}</dd>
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
                <VariantPicker product={product} cart={cart} />
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="h2-bold">Custom Reviews</h2>
        <ReviewList
          userId={userId || ""}
          productId={product.id}
          productSlug={product.slug}
        />
      </section>
    </>
  );
};

export default ProductDetailPage;
