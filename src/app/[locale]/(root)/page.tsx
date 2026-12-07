import Image from "next/image";
import HeroSlides from "@/components/shared/hero-slides";
import DealsCountdown from "@/components/shared/deals-countdown";
import { dealsRoundEnd } from "@/lib/deals";
import { localizedAlternates } from "@/lib/seo";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import ProductList from "@/components/shared/product/product-list";
import RouteNode, { RouteLine } from "@/components/shared/route-node";
import { listCategories, listProductsInScope } from "@/lib/data/catalog";
import { parseFilters, queryCatalog } from "@/lib/catalog-filters";
import { categoryName } from "@/lib/i18n/catalog-terms";
import { FREE_SHIPPING_MIN_PRICE, SHIPPING_PRICE, WITHDRAWAL_DAYS } from "@/lib/constants";
import { formatCurrency, type SiteLocale } from "@/lib/utils";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Home"), getLocale()]);
  return { title: t("title"), alternates: localizedAlternates("", locale) };
}

const HomePage = async () => {
  const [products, categories, locale, t] = await Promise.all([
    listProductsInScope({}),
    listCategories(),
    getLocale() as Promise<SiteLocale>,
    getTranslations("Home"),
  ]);
  const base = parseFilters({});
  const deals = queryCatalog(products, { ...base, onSale: true }, { detailed: false });
  const topRated = queryCatalog(products, { ...base, sort: "rating" }, { detailed: false });

  // The shop's terms as a short route: the same numbers checkout uses
  const rules = [
    {
      title: t("shippingTitle", { min: formatCurrency(FREE_SHIPPING_MIN_PRICE, locale).replace(/[.,]00$/, "") }),
      text: t("shippingText", { fee: formatCurrency(SHIPPING_PRICE, locale) }),
    },
    { title: t("withdrawTitle", { days: WITHDRAWAL_DAYS }), text: t("withdrawText") },
    { title: t("payTitle"), text: t("payText") },
    { title: t("pricesTitle"), text: t("pricesText") },
  ];

  return (
    <>
      <section className="grid items-center gap-8 pt-6 md:grid-cols-[1fr_1.15fr] md:gap-12 md:pt-10">
        <div className="space-y-5">
          <p className="text-xs font-semibold tracking-[0.14em] text-brand uppercase">{t("eyebrow")}</p>
          <h1 className="font-heading text-5xl leading-[0.95] font-bold md:text-7xl">{t("heroTitle")}</h1>
          <p className="max-w-md text-muted-foreground">{t("heroText")}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Button asChild size="lg">
              <Link href="/search">{t("heroAll")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/deals">{t("heroDeals")}</Link>
            </Button>
          </div>
        </div>
        <HeroSlides
          images={[
            { src: "/images/banners/city-riders.jpg", position: "60% center" },
            { src: "/images/banners/canal-street.jpg", position: "40% 60%" },
            { src: "/images/banners/bridge-rider.jpg", position: "55% center" },
          ]}
        />
      </section>

      <section aria-labelledby="rules-title" className="mt-10 rounded-2xl bg-card p-6 md:p-8">
        <h2 id="rules-title" className="sr-only">
          {t("rulesTitle")}
        </h2>
        <ol className="grid gap-6 md:grid-cols-4 md:gap-0">
          {rules.map((rule, index) => (
            <li key={rule.title} className="space-y-2 md:pr-6">
              {/* One continuous route across the card: each stretch runs to the next stop, the last to a finish */}
              <div className="flex items-center md:-mr-6">
                <RouteNode n={index + 1} />
                <RouteLine travelled className="hidden md:block" />
                {index === rules.length - 1 && (
                  <span aria-hidden className="hidden size-3.5 shrink-0 rounded-full border-[3px] border-brand bg-card md:block" />
                )}
              </div>
              <p className="pt-1 text-sm font-semibold">{rule.title}</p>
              <p className="text-sm text-muted-foreground">{rule.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="h2-bold">{t("categories")}</h2>
          <Link href="/search" className="text-sm font-medium underline-offset-4 hover:underline">
            {t("allProducts")}
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => (
            <li key={category.slug} className="relative">
              <div className="relative mb-2 aspect-[4/3] overflow-hidden rounded-2xl bg-photo">
                <Image
                  src={`/images/categories/${category.slug}.jpg`}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 46vw"
                  className="object-cover"
                />
              </div>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <Link href={`/category/${category.slug}`} className="font-medium outline-none after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-foreground">
                  {categoryName(category.slug, category.name, locale)}
                </Link>
                <span className="tabular text-muted-foreground">
                  <span className="sr-only">{t("productCount", { count: category.count })}</span>
                  <span aria-hidden>{category.count}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {deals.total > 0 && (
        <ProductList
          data={deals.items.slice(0, 4)}
          title={t("deals")}
          badge={<DealsCountdown roundEnd={dealsRoundEnd().toISOString()} />}
          action={{ href: "/deals", label: t("seeAllDeals", { count: deals.total }) }}
        />
      )}
      {topRated.total > 0 && (
        <ProductList
          data={topRated.items.slice(0, 4)}
          title={t("topRated")}
          action={{ href: "/search?sort=rating", label: t("more") }}
        />
      )}
    </>
  );
};

export default HomePage;
