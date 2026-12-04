import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { listCategories } from "@/lib/data/catalog";
import { SearchIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { categoryName } from "@/lib/i18n/catalog-terms";

// search component
const Search = async () => {
  const categories = await listCategories();
  const locale = await getLocale();
  const t = await getTranslations("Header");

  return (
    <form action={`/${locale}/search`} method="GET">
      <div className="flex w-full max-w-xl items-center space-x-2">
        <Select name="category">
          <SelectTrigger className="w-40 lg:w-[180px]">
            <SelectValue placeholder={t("allCategories")} />
          </SelectTrigger>
          <SelectContent
            position="popper"
            side="bottom"
            align="start"
            sideOffset={4}
          >
            <SelectItem key="All" value="all">
              {t("allCategories")}
            </SelectItem>
            {categories.map((x) => (
              <SelectItem key={x.slug} value={x.slug}>
                {categoryName(x.slug, x.name, locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          name="q"
          type="text"
          placeholder={t("searchPlaceholder")}
          aria-label={t("search")}
          className="w-40 lg:w-[300px]"
        />
        <Button aria-label={t("search")}>
          <SearchIcon />
        </Button>
      </div>
    </form>
  );
};

export default Search;
