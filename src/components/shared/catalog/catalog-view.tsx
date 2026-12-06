import { Link } from "@/i18n/navigation";
import { CheckIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn, formatCurrency, type SiteLocale } from "@/lib/utils";
import { attributeName, attributeValue } from "@/lib/i18n/catalog-terms";
import ProductCard from "@/components/shared/product/product-card";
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
  const sorts: Sort[] = filters.q ? ["relevance", "newest", "price-asc", "price-desc"] : ["newest", "price-asc", "price-desc"];

  return (
    <div className="grid gap-6 md:grid-cols-[240px_1fr]">
      <aside className="h-fit space-y-6 rounded-md border bg-card p-4 text-sm shadow-sm">
        {subcategories && (
          <nav aria-label={subcategories.title}>
            <div className="mb-2 font-semibold">{subcategories.title}</div>
            <ul className="space-y-1">
              <li>
                <Link href={subcategories.allHref} className={cn("block rounded px-2 py-1 hover:bg-muted", subcategories.allActive && "bg-muted font-medium")}>
                  {t("all")}
                </Link>
              </li>
              {subcategories.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={link.active ? "page" : undefined}
                    className={cn("flex justify-between rounded px-2 py-1 hover:bg-muted", link.active && "bg-muted font-medium")}
                  >
                    <span>{link.name}</span>
                    <span className="text-muted-foreground">{link.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {result.facets.map((facet) =>
          facet.values.length === 0 ? null : (
            <details key={facet.key} open className="border-t pt-4 first:border-t-0 first:pt-0">
              <summary className="cursor-pointer font-semibold">{facetLabel(facet)}</summary>
              <ul className="mt-2 space-y-1">
                {facet.values.map((v) => {
                  const content = (
                    <>
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center rounded-sm border",
                            v.selected && "border-primary bg-primary text-primary-foreground",
                          )}
                        >
                          {v.selected && <CheckIcon className="size-3" />}
                        </span>
                        {valueLabel(facet, v.value)}
                      </span>
                      <span className="text-muted-foreground">{v.count}</span>
                    </>
                  );
                  // A value no product would match is shown but not offered as a link
                  return (
                    <li key={v.value}>
                      {v.count === 0 && !v.selected ? (
                        <span className="flex justify-between px-2 py-1 text-muted-foreground/60">{content}</span>
                      ) : (
                        <Link
                          href={href(toggleFilter(filters, facet.key, v.value))}
                          scroll={false}
                          rel="nofollow"
                          aria-pressed={v.selected}
                          className="flex justify-between rounded px-2 py-1 hover:bg-muted"
                        >
                          {content}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </details>
          ),
        )}
      </aside>

      <section className="space-y-4" aria-label={t("productsRegion")}>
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
                className={cn("rounded-md px-3 py-1.5 hover:bg-muted", filters.sort === sort && "bg-primary text-primary-foreground hover:bg-primary/90")}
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
                className="flex items-center gap-1 rounded-full border px-3 py-1 hover:bg-muted"
              >
                <span className="text-muted-foreground">{a.label}:</span> {a.text}
                <XIcon className="size-3.5" aria-label={t("removeFilter")} />
              </Link>
            ))}
            {hasFilters(filters) && (
              <Link href={href(clearFilters(filters))} scroll={false} className="font-medium text-primary hover:underline">
                {t("clearAll")}
              </Link>
            )}
          </div>
        )}

        {result.items.length === 0 ? (
          <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
            {t("noMatch")}
            {hasFilters(filters) && (
              <>
                {" "}
                <Link href={href(clearFilters(filters))} className="text-primary hover:underline">
                  {t("clearAllFilters")}
                </Link>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {result.pageCount > 1 && (
          <nav aria-label={t("pages")} className="flex flex-wrap items-center justify-center gap-1 pt-4 text-sm">
            {result.page > 1 && (
              <Link href={href({ ...filters, page: result.page - 1 })} className="rounded-md px-3 py-1.5 hover:bg-muted">
                {t("previous")}
              </Link>
            )}
            {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((page) => (
              <Link
                key={page}
                href={href({ ...filters, page })}
                aria-current={page === result.page ? "page" : undefined}
                className={cn("rounded-md px-3 py-1.5 hover:bg-muted", page === result.page && "bg-primary text-primary-foreground hover:bg-primary/90")}
              >
                {page}
              </Link>
            ))}
            {result.page < result.pageCount && (
              <Link href={href({ ...filters, page: result.page + 1 })} className="rounded-md px-3 py-1.5 hover:bg-muted">
                {t("next")}
              </Link>
            )}
          </nav>
        )}
      </section>
    </div>
  );
};

export default CatalogView;
