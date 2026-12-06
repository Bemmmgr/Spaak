import { SearchIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Site search: one pill field; category and other filters are refined on the results page
const Search = async () => {
  const locale = await getLocale();
  const t = await getTranslations("Header");

  return (
    <form action={`/${locale}/search`} method="GET" role="search" className="relative w-full">
      <Input
        name="q"
        type="search"
        placeholder={t("searchPlaceholder")}
        aria-label={t("search")}
        className="h-11 rounded-full pr-12 pl-5"
      />
      <Button type="submit" size="icon" aria-label={t("search")} className="absolute top-1/2 right-1 size-9 -translate-y-1/2">
        <SearchIcon />
      </Button>
    </form>
  );
};

export default Search;
