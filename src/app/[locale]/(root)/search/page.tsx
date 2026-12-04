import type { Metadata } from "next";
import { redirectLocalized } from "@/i18n/server";
import Breadcrumbs from "@/components/shared/catalog/breadcrumbs";
import CatalogView from "@/components/shared/catalog/catalog-view";
import { listCategories, listProductsInScope } from "@/lib/data/catalog";
import { hasFilters, parseFilters, queryCatalog, type SearchParams } from "@/lib/catalog-filters";
import { getLocale, getTranslations } from "next-intl/server";
import { categoryName } from "@/lib/i18n/catalog-terms";

type Props = { searchParams: Promise<SearchParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = parseFilters(await searchParams);
  const t = await getTranslations("Catalog");
  return { title: q ? t("searchCrumb", { q }) : t("allProducts") };
}

const SearchPage = async ({ searchParams }: Props) => {
  const filters = parseFilters(await searchParams);
  const tree = await listCategories();

  // A category picked in the header without search text or other filters has its own page
  const onlyCategory = filters.category && !filters.q && !hasFilters({ ...filters, category: "" });
  if (onlyCategory && tree.some((c) => c.slug === filters.category)) return redirectLocalized(`/category/${filters.category}`);

  const products = await listProductsInScope({ q: filters.q || undefined });
  const locale = await getLocale();
  const t = await getTranslations("Catalog");
  const categories = tree.map((c) => ({ slug: c.slug, name: categoryName(c.slug, c.name, locale) }));
  // Spec filters only make sense once the results are narrowed to one category
  const result = queryCatalog(products, filters, { detailed: Boolean(filters.category), categories });

  return (
    <>
      <Breadcrumbs items={[{ name: filters.q ? t("searchCrumb", { q: filters.q }) : t("allProducts") }]} />
      <h1 className="h2-bold mb-6">{filters.q ? t("resultsFor", { q: filters.q }) : t("allProducts")}</h1>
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
