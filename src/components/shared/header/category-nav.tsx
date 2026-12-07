import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { listCategories } from "@/lib/data/catalog";
import { categoryName } from "@/lib/i18n/catalog-terms";
import CategoryBar from "./category-bar";
import LanguageSwitcher from "./language-switcher";

// Categories with the most everyday demand, linked directly beside the menu
const SHORTCUTS = ["lights", "locks", "tyres-tubes"];

const CategoryNav = async () => {
  const [tree, locale, t] = await Promise.all([listCategories(), getLocale(), getTranslations("Header")]);
  const categories = tree.map((c) => ({
    slug: c.slug,
    name: categoryName(c.slug, c.name, locale),
    children: c.children.map((child) => ({ slug: child.slug, name: categoryName(child.slug, child.name, locale) })),
  }));

  return (
    <CategoryBar categories={categories} shortcuts={SHORTCUTS} labels={{ all: t("allCategoriesMenu"), deals: t("deals"), nav: t("mainNav") }}>
      <Suspense>
        <LanguageSwitcher />
      </Suspense>
    </CategoryBar>
  );
};

export default CategoryNav;
