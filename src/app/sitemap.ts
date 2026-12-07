import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { listCategories, listSitemapProducts } from "@/lib/data/catalog";
import { absoluteUrl } from "@/lib/seo";

// Built from the live catalogue on request, not at build time (the build has no database)
export const dynamic = "force-dynamic";

/** One entry per page in the default language, with the other language as an alternate. */
function entry(path: string, options: Omit<MetadataRoute.Sitemap[number], "url" | "alternates"> = {}): MetadataRoute.Sitemap[number] {
  return {
    url: absoluteUrl(`/${routing.defaultLocale}${path}`),
    alternates: { languages: Object.fromEntries(routing.locales.map((locale) => [locale, absoluteUrl(`/${locale}${path}`)])) },
    ...options,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([listCategories(), listSitemapProducts()]);

  return [
    entry("", { changeFrequency: "daily", priority: 1 }),
    entry("/deals", { changeFrequency: "daily", priority: 0.8 }),
    ...categories.flatMap((top) => [
      entry(`/category/${top.slug}`, { changeFrequency: "weekly", priority: 0.7 }),
      ...top.children.map((child) => entry(`/category/${top.slug}/${child.slug}`, { changeFrequency: "weekly", priority: 0.6 })),
    ]),
    ...products.map((product) => entry(`/product/${product.slug}`, { lastModified: product.createdAt, changeFrequency: "weekly", priority: 0.6 })),
    ...["/returns", "/terms", "/privacy"].map((path) => entry(path, { changeFrequency: "yearly", priority: 0.2 })),
  ];
}
