import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Breadcrumbs from "@/components/shared/catalog/breadcrumbs";
import CatalogView from "@/components/shared/catalog/catalog-view";
import { listCategories, listProductsInScope } from "@/lib/data/catalog";
import { parseFilters, queryCatalog, type SearchParams } from "@/lib/catalog-filters";
import { categoryName } from "@/lib/i18n/catalog-terms";

type Props = { searchParams: Promise<SearchParams> };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Catalog");
  return { title: t("dealsTitle") };
}

// Every product with a variant reduced right now. The same catalogue view as
// search, with the "on sale" filter fixed on.
const DealsPage = async ({ searchParams }: Props) => {
  const filters = { ...parseFilters(await searchParams), onSale: true };
  const [tree, products, locale, t] = await Promise.all([
    listCategories(),
    listProductsInScope({}),
    getLocale(),
    getTranslations("Catalog"),
  ]);
  const categories = tree.map((c) => ({ slug: c.slug, name: categoryName(c.slug, c.name, locale) }));
  const result = queryCatalog(products, filters, { detailed: Boolean(filters.category), categories });
  // The offers filter cannot be switched off here
  result.facets = result.facets.filter((facet) => facet.key !== "sale");

  return (
    <>
      <Breadcrumbs items={[{ name: t("dealsTitle") }]} />
      <h1 className="h2-bold mb-2">{t("dealsTitle")}</h1>
      <p className="mb-6 text-sm text-muted-foreground">{t("dealsIntro")}</p>
      <CatalogView
        basePath="/deals"
        filters={filters}
        result={result}
        categoryNames={Object.fromEntries(categories.map((c) => [c.slug, c.name]))}
      />
    </>
  );
};

export default DealsPage;
