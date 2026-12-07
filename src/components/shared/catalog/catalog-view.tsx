import { Link } from "@/i18n/navigation";
import { CheckIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn, formatCurrency, type SiteLocale } from "@/lib/utils";
import { attributeName, attributeValue } from "@/lib/i18n/catalog-terms";
import ProductCard from "@/components/shared/product/product-card";
import FilterPanel from "./filter-panel";
import {
  PRICE_BUCKETS,
  type CatalogResult,
  type Facet,
  type Filters,
  type Sort,
  clearFilters,
  filtersToQuery,
  hasFilters,
  toggleFilter,
} from "@/lib/catalog-filters";

export type SubcategoryLink = { name: string; href: string; count: number; active: boolean };

type Props = {
  /** Path the filter links point at, e.g. /category/lights or /search */
  basePath: string;
  filters: Filters;
  result: CatalogResult;
  /** Subcategory navigation shown above the filters on category pages */
  subcategories?: { title: string; allHref: string; allActive: boolean; links: SubcategoryLink[] };
  /** Display names for the category facet (search page) */
  categoryNames?: Record<string, string>;
};

/** Filters with a fixed meaning; any other key is a spec or variant option */
const FIXED_FACETS = ["category", "brand", "price", "stock", "sale", "rating"] as const;

const CatalogView = ({ basePath, filters, result, subcategories, categoryNames = {} }: Props) => {
  const t = useTranslations("Catalog");
  const locale = useLocale() as SiteLocale;
  const href = (next: Filters) => `${basePath}${filtersToQuery(next)}`;
  // Whole euros read better in filter labels: "€ 25" rather than "€ 25,00"
  const money = (amount: number) => formatCurrency(amount, locale).replace(/[.,]00$/, "");

  const priceLabel = (value: string) => {
    const bucket = PRICE_BUCKETS.find((b) => b.value === value);
    if (!bucket) return value;
    if (bucket.min === 0) return t("priceUnder", { max: money(bucket.max) });
    if (bucket.max === Infinity) return t("priceOver", { min: money(bucket.min) });
    return t("priceBetween", { min: money(bucket.min), max: money(bucket.max) });
  };
  const facetLabel = (facet: Facet) =>
    (FIXED_FACETS as readonly string[]).includes(facet.key) ? t(`facet.${facet.key as (typeof FIXED_FACETS)[number]}`) : attributeName(facet.key, locale);
  const valueLabel = (facet: Facet, value: string) => {
    switch (facet.key) {
      case "price":
        return priceLabel(value);
      case "stock":
        return t("inStockOnly");
      case "sale":
        return t("onSaleOnly");
      case "rating":
        return t("ratingAtLeast", { stars: Number(value) });
      case "category":
        return categoryNames[value] ?? value;
      case "brand":
        return value;
      default:
        return attributeValue(value, locale);
    }
  };

  const active = result.facets.flatMap((facet) =>
    facet.values.filter((v) => v.selected).map((v) => ({ key: facet.key, label: facetLabel(facet), value: v.value, text: valueLabel(facet, v.value) })),
  );
  const sorts: Sort[] = filters.q
    ? ["relevance", "newest", "rating", "price-asc", "price-desc"]
    : ["newest", "rating", "price-asc", "price-desc"];
  const pill = "rounded-full px-3.5 py-1.5";

  return (
    <div className="space-y-7">
      {subcategories && (
        <nav aria-label={subcategories.title}>
          <ul className="flex flex-wrap gap-2.5 text-sm">
            {[{ name: t("all"), href: subcategories.allHref, count: undefined, active: subcategories.allActive }, ...subcategories.links].map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={link.active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-4 py-2 font-medium",
                    link.active ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:border-foreground",
                  )}
                >
                  {link.name}
                  {link.count !== undefined && (
                    <span className={cn("tabular font-normal", link.active ? "text-primary-foreground/70" : "text-muted-foreground")}>{link.count}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="grid gap-8 md:grid-cols-[240px_1fr] lg:gap-10">
        <FilterPanel label={t("filters")} activeCount={active.length}>
          {result.facets.map((facet) =>
            facet.values.length === 0 ? null : (
              <details key={facet.key} open className="group border-b py-4 first:pt-0">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                  {facetLabel(facet)}
                  <span aria-hidden className="text-muted-foreground">
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <ul className="mt-3 space-y-0.5">
                  {facet.values.map((v) => {
                    const content = (
                      <>
                        <span className="flex items-center gap-2.5">
                          <span
                            aria-hidden
                            className={cn(
                              "flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input bg-card",
                              v.selected && "border-brand bg-brand text-brand-foreground",
                            )}
                          >
                            {v.selected && <CheckIcon className="size-3" />}
                          </span>
                          {valueLabel(facet, v.value)}
                        </span>
                        <span className="tabular text-muted-foreground">{v.count}</span>
                      </>
                    );
                    // A value no product would match is shown but not offered as a link
                    return (
                      <li key={v.value}>
                        {v.count === 0 && !v.selected ? (
                          <span className="flex justify-between py-1 text-muted-foreground [&_[aria-hidden]]:opacity-50">{content}</span>
                        ) : (
                          <Link
                            href={href(toggleFilter(filters, facet.key, v.value))}
                            scroll={false}
                            rel="nofollow"
                            className="-mx-2 flex justify-between rounded-md px-2 py-1 hover:bg-secondary"
                          >
                            {content}
                            {v.selected && <span className="sr-only"> ({t("selected")})</span>}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </details>
            ),
          )}
        </FilterPanel>

        <section className="min-w-0 space-y-5" aria-label={t("productsRegion")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {t("products", { count: result.total })}
            </p>
            <div className="flex flex-wrap items-center gap-1 text-sm">
              <span className="mr-1 text-muted-foreground">{t("sortBy")}</span>
              {sorts.map((sort) => (
                <Link
                  key={sort}
                  href={href({ ...filters, sort, page: 1 })}
                  scroll={false}
                  rel="nofollow"
                  aria-current={filters.sort === sort ? "true" : undefined}
                  className={cn(pill, filters.sort === sort ? "bg-primary text-primary-foreground" : "hover:bg-secondary")}
                >
                  {t(`sort.${sort}`)}
                </Link>
              ))}
            </div>
          </div>

          {active.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {active.map((a) => (
                <Link
                  key={`${a.key}-${a.value}`}
                  href={href(toggleFilter(filters, a.key, a.value))}
                  scroll={false}
                  rel="nofollow"
                  className="flex items-center gap-1.5 rounded-full border border-input bg-card px-3 py-1 hover:border-foreground"
                >
                  <span className="text-muted-foreground">{a.label}:</span> {a.text}
                  <XIcon className="size-3.5" aria-label={t("removeFilter")} />
                </Link>
              ))}
              {hasFilters(filters) && (
                <Link href={href(clearFilters(filters))} scroll={false} className="px-1 font-medium underline underline-offset-4">
                  {t("clearAll")}
                </Link>
              )}
            </div>
          )}

          <h2 className="sr-only">{t("productsRegion")}</h2>
          {result.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              {t("noMatch")}
              {hasFilters(filters) && (
                <>
                  {" "}
                  <Link href={href(clearFilters(filters))} className="font-medium text-foreground underline underline-offset-4">
                    {t("clearAllFilters")}
                  </Link>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3 lg:gap-x-5">
              {result.items.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 3} />
              ))}
            </div>
          )}

          {result.pageCount > 1 && (
            <nav aria-label={t("pages")} className="flex flex-wrap items-center justify-center gap-1 pt-6 text-sm">
              {result.page > 1 && (
                <Link href={href({ ...filters, page: result.page - 1 })} className={cn(pill, "hover:bg-secondary")}>
                  {t("previous")}
                </Link>
              )}
              {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((page) => (
                <Link
                  key={page}
                  href={href({ ...filters, page })}
                  aria-current={page === result.page ? "page" : undefined}
                  className={cn(pill, "tabular", page === result.page ? "bg-primary text-primary-foreground" : "hover:bg-secondary")}
                >
                  {page}
                </Link>
              ))}
              {result.page < result.pageCount && (
                <Link href={href({ ...filters, page: result.page + 1 })} className={cn(pill, "hover:bg-secondary")}>
                  {t("next")}
                </Link>
              )}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
};

export default CatalogView;
