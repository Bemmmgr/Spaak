import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export type Crumb = { name: string; href?: string };

// Trail from the home page to the current page; the last crumb is not a link
const Breadcrumbs = ({ items }: { items: Crumb[] }) => {
  const t = useTranslations("Catalog");
  return (
  <nav aria-label={t("breadcrumb")} className="mb-4 pt-2 text-[13px] text-muted-foreground">
    <ol className="flex flex-wrap items-center gap-1">
      {[{ name: t("home"), href: "/" }, ...items].map((crumb, index, all) => (
        <li key={`${crumb.name}-${index}`} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden>/</span>}
          {crumb.href && index < all.length - 1 ? (
            <Link href={crumb.href} className="hover:text-foreground hover:underline">
              {crumb.name}
            </Link>
          ) : (
            <span aria-current="page" className="text-foreground">
              {crumb.name}
            </span>
          )}
        </li>
      ))}
    </ol>
  </nav>
  );
};

export default Breadcrumbs;
