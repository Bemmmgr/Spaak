import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { listCategories } from "@/lib/data/catalog";
import { categoryName } from "@/lib/i18n/catalog-terms";

// Row of top-level categories under the header (wide screens; small screens use the drawer)
const CategoryNav = async () => {
  const categories = await listCategories();
  const locale = await getLocale();
  const t = await getTranslations("Header");

  return (
    <nav aria-label={t("mainNav")} className="hidden md:block">
      <ul className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-5 pb-3 text-sm md:px-10">
        {categories.map((category) => (
          <li key={category.slug} className="shrink-0">
            <Link href={`/category/${category.slug}`} className="hover:underline">
              {categoryName(category.slug, category.name, locale)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default CategoryNav;
