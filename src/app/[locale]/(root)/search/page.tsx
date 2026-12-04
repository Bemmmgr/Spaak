import type { Metadata } from "next";
import { redirectLocalized } from "@/i18n/server";
import Breadcrumbs from "@/components/shared/catalog/breadcrumbs";
import CatalogView from "@/components/shared/catalog/catalog-view";
import { listCategories, listProductsInScope } from "@/lib/data/catalog";
import { hasFilters, parseFilters, queryCatalog, type SearchParams } from "@/lib/catalog-filters";

type Props = { searchParams: Promise<SearchParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = parseFilters(await searchParams);
  return { title: q ? `Search: ${q}` : "All products" };
}

const SearchPage = async ({ searchParams }: Props) => {
  const filters = parseFilters(await searchParams);
  const tree = await listCategories();

  // A category picked in the header without search text or other filters has its own page
  const onlyCategory = filters.category && !filters.q && !hasFilters({ ...filters, category: "" });
  if (onlyCategory && tree.some((c) => c.slug === filters.category)) return redirectLocalized(`/category/${filters.category}`);

  const products = await listProductsInScope({ q: filters.q || undefined });
  const categories = tree.map((c) => ({ slug: c.slug, name: c.name }));
  // Spec filters only make sense once the results are narrowed to one category
  const result = queryCatalog(products, filters, { detailed: Boolean(filters.category), categories });

  return (
    <>
      <Breadcrumbs items={[{ name: filters.q ? `Search: ${filters.q}` : "All products" }]} />
      <h1 className="h2-bold mb-6">{filters.q ? `Results for “${filters.q}”` : "All products"}</h1>
      <CatalogView
        basePath="/search"
        filters={filters}
        result={result}
        categoryNames={Object.fromEntries(categories.map((c) => [c.slug, c.name]))}
      />
    </>
  );
};

export default SearchPage;
