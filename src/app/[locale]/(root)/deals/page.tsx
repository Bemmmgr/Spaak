import type { Metadata } from "next";
import Image from "next/image";
import DealsCountdown from "@/components/shared/deals-countdown";
import { dealsRoundEnd } from "@/lib/deals";
import { localizedAlternates } from "@/lib/seo";
import { getLocale, getTranslations } from "next-intl/server";
import Breadcrumbs from "@/components/shared/catalog/breadcrumbs";
import CatalogView from "@/components/shared/catalog/catalog-view";
import { listCategories, listProductsInScope } from "@/lib/data/catalog";
import { parseFilters, queryCatalog, type SearchParams } from "@/lib/catalog-filters";
import { categoryName } from "@/lib/i18n/catalog-terms";

type Props = { searchParams: Promise<SearchParams> };

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations("Catalog"), getLocale()]);
  return { title: t("dealsTitle"), description: t("dealsIntro"), alternates: localizedAlternates("/deals", locale) };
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
      <section className="mb-8 grid overflow-hidden rounded-3xl bg-inverse text-inverse-foreground md:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col justify-center gap-3 p-6 md:p-10">
          <h1 className="h1-bold">{t("dealsTitle")}</h1>
          <p className="max-w-md text-sm text-inverse-muted">{t("dealsIntro")}</p>
          <DealsCountdown roundEnd={dealsRoundEnd().toISOString()} tone="dark" className="self-start" />
        </div>
        <div className="relative aspect-[16/9] md:aspect-auto md:min-h-64">
          <Image
            src="/images/banners/canal-street.jpg"
            alt=""
            fill
            priority
            sizes="(min-width: 768px) 55vw, 100vw"
            className="object-cover object-[40%_60%]"
          />
        </div>
      </section>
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
