import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Breadcrumbs from "@/components/shared/catalog/breadcrumbs";
import CatalogView from "@/components/shared/catalog/catalog-view";
import { getCategoryPath, listProductsInScope } from "@/lib/data/catalog";
import { parseFilters, queryCatalog, type SearchParams } from "@/lib/catalog-filters";

type Props = { params: Promise<{ slug: string[] }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = await getCategoryPath((await params).slug);
  return { title: path ? (path.sub?.name ?? path.top.name) : "Category not found" };
}

// /category/lights lists a top-level category, /category/lights/front-lights one subcategory
const CategoryPage = async ({ params, searchParams }: Props) => {
  const path = await getCategoryPath((await params).slug);
  if (!path) notFound();
  const { top, sub } = path;

  // The category comes from the path, so a category parameter is ignored here
  const filters = { ...parseFilters(await searchParams), category: "" };
  const products = await listProductsInScope({ categorySlug: (sub ?? top).slug });
  const result = queryCatalog(products, filters, { detailed: true });

  const topHref = `/category/${top.slug}`;
  const basePath = sub ? `${topHref}/${sub.slug}` : topHref;

  return (
    <>
      <Breadcrumbs items={sub ? [{ name: top.name, href: topHref }, { name: sub.name }] : [{ name: top.name }]} />
      <h1 className="h2-bold mb-6">{sub?.name ?? top.name}</h1>
      <CatalogView
        basePath={basePath}
        filters={filters}
        result={result}
        subcategories={{
          title: top.name,
          allHref: topHref,
          allActive: !sub,
          links: top.children.map((child) => ({
            name: child.name,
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
