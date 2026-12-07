import { localizedAlternates } from "@/lib/seo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Breadcrumbs from "@/components/shared/catalog/breadcrumbs";
import CatalogView from "@/components/shared/catalog/catalog-view";
import { getCategoryPath, listProductsInScope } from "@/lib/data/catalog";
import { parseFilters, queryCatalog, type SearchParams } from "@/lib/catalog-filters";
import { getLocale, getTranslations } from "next-intl/server";
import { categoryName } from "@/lib/i18n/catalog-terms";

type Props = { params: Promise<{ slug: string[] }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = await getCategoryPath((await params).slug);
  const locale = await getLocale();
  if (!path) return { title: (await getTranslations("Catalog"))("notFound") };
  const current = path.sub ?? path.top;
  const href = path.sub ? `/category/${path.top.slug}/${path.sub.slug}` : `/category/${path.top.slug}`;
  return { title: categoryName(current.slug, current.name, locale), alternates: localizedAlternates(href, locale) };
}

// /category/lights lists a top-level category, /category/lights/front-lights one subcategory
const CategoryPage = async ({ params, searchParams }: Props) => {
  const path = await getCategoryPath((await params).slug);
  if (!path) notFound();
  const { top, sub } = path;
  const locale = await getLocale();
  const name = (c: { slug: string; name: string }) => categoryName(c.slug, c.name, locale);

  // The category comes from the path, so a category parameter is ignored here
  const filters = { ...parseFilters(await searchParams), category: "" };
  const products = await listProductsInScope({ categorySlug: (sub ?? top).slug });
  const result = queryCatalog(products, filters, { detailed: true });

  const topHref = `/category/${top.slug}`;
  const basePath = sub ? `${topHref}/${sub.slug}` : topHref;

  return (
    <>
      <Breadcrumbs items={sub ? [{ name: name(top), href: topHref }, { name: name(sub) }] : [{ name: name(top) }]} />
      <h1 className="h1-bold mb-6">{name(sub ?? top)}</h1>
      <CatalogView
        basePath={basePath}
        filters={filters}
        result={result}
        subcategories={{
          title: name(top),
          allHref: topHref,
          allActive: !sub,
          links: top.children.map((child) => ({
            name: name(child),
            href: `${topHref}/${child.slug}`,
            count: child.count,
            active: child.slug === sub?.slug,
          })),
        }}
      />
    </>
  );
};

export default CategoryPage;
