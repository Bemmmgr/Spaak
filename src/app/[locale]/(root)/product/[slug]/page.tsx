import { cache } from "react";
import type { Metadata } from "next";
import { absoluteUrl, jsonLdScript, localizedAlternates, openGraphBase, productJsonLd, summary } from "@/lib/seo";
import ReviewList from "./review-list";
import { getProductReviews } from "@/lib/data/reviews";
import { notFound } from "next/navigation";
import { getMyCart } from "@/lib/actions/cart.actions";
import { getProductBySlug } from "@/lib/data/catalog";

import { Badge } from "@/components/ui/badge";
import VariantPicker from "@/components/shared/product/variant-picker";
import { cardPrice, productDescription } from "@/lib/catalog";
import { getLocale, getTranslations } from "next-intl/server";
import { attributeName, attributeValue, categoryName } from "@/lib/i18n/catalog-terms";
import ProductImages from "@/components/shared/product/product-image";
import Rating from "@/components/shared/product/rating";
import Breadcrumbs, { type Crumb } from "@/components/shared/catalog/breadcrumbs";
import { Link } from "@/i18n/navigation";

// Metadata and the page ask for the same product once per request
const loadProduct = cache(getProductBySlug);

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const [product, locale] = await Promise.all([loadProduct(slug), getLocale()]);
  if (!product) return {};
  const description = summary(productDescription(product, locale));
  const title = product.name.startsWith(product.brand) ? product.name : `${product.brand} ${product.name}`;
  return {
    title,
    description,
    alternates: localizedAlternates(`/product/${product.slug}`, locale),
    openGraph: { ...openGraphBase(locale), title, description },
  };
}

// Product details page
const ProductDetailPage = async (props: {
  params: Promise<{ slug: string }>;
}) => {
  const { slug } = await props.params;

  const product = await loadProduct(slug);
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

  const specs = Object.entries(
    product.specs.reduce<Record<string, string[]>>((acc, spec) => {
      (acc[spec.key] ??= []).push(spec.value);
      return acc;
    }, {}),
  );
  const ratingText = Number(product.rating).toFixed(1).replace(".", locale === "nl" ? "," : ".");

  const jsonLd = productJsonLd(product, absoluteUrl(`/${locale}/product/${product.slug}`), summary(productDescription(product, locale), 300));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
      <Breadcrumbs items={crumbs} />
      <section className="grid gap-10 md:grid-cols-[3fr_2fr] lg:gap-12">
        <div className="relative">
          <ProductImages images={product.images} name={product.name} categorySlug={category.parent?.slug ?? category.slug} />
          {price.wasPrice && (
            <Badge variant="tag" className="absolute top-4 left-4">
              {t("percentOff", { percent: price.percentOff })}
            </Badge>
          )}
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <Link
              href={`/search?brand=${encodeURIComponent(product.brand)}`}
              className="text-[13px] font-semibold tracking-[0.08em] text-muted-foreground uppercase hover:underline"
              aria-label={t("brandLink", { brand: product.brand })}
            >
              {product.brand}
            </Link>
            <h1 className="font-heading text-4xl leading-[1.05] font-bold lg:text-5xl">{product.name}</h1>
            <a href="#reviews" className="inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline">
              {product.numReviews > 0 && <Rating value={Number(product.rating)} />}
              {product.numReviews > 0 && <span className="tabular font-medium">{ratingText}</span>}
              <span>{t("reviews", { count: product.numReviews })}</span>
            </a>
          </div>

          {product.archivedAt ? (
            <p role="status" className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
              {t("archived")}
            </p>
          ) : (
            <VariantPicker product={product} cart={cart} />
          )}
        </div>
      </section>

      <section className="mt-16 grid gap-10 md:grid-cols-[3fr_2fr] lg:gap-12">
        <div>
          <h2 className="mb-3 text-3xl font-bold">{t("about")}</h2>
          <p className="max-w-prose leading-relaxed">{productDescription(product, locale)}</p>
        </div>
        {specs.length > 0 && (
          <div>
            <h2 className="mb-3 text-3xl font-bold">{t("specifications")}</h2>
            <dl className="border-t border-foreground text-sm">
              {specs.map(([key, values]) => (
                <div key={key} className="grid grid-cols-[minmax(8rem,40%)_1fr] gap-4 border-b py-2.5">
                  <dt className="text-muted-foreground">{attributeName(key, locale)}</dt>
                  <dd className="font-mono text-[13px]">{values.map((value) => attributeValue(value, locale)).join(", ")}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>

      <section id="reviews" className="mt-16 scroll-mt-20 space-y-6">
        <h2 className="text-3xl font-bold">{t("reviewsTitle")}</h2>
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
