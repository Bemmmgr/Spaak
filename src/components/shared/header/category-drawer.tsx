import { Suspense } from "react";
import { MenuIcon } from "lucide-react";
import LanguageSwitcher from "./language-switcher";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { listCategories } from "@/lib/data/catalog";
import { getLocale, getTranslations } from "next-intl/server";
import { categoryName } from "@/lib/i18n/catalog-terms";
import { Link } from "@/i18n/navigation";

// category drawer
const CategoryDrawer = async () => {
  const categories = await listCategories();
  const locale = await getLocale();
  const t = await getTranslations("Header");

  return (
    <Drawer direction="left">
      <DrawerTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("categories")}>
          <MenuIcon />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="h-full max-w-sm overflow-y-auto">
        <DrawerHeader>
          <DrawerTitle>{t("chooseCategory")}</DrawerTitle>
          <div className="space-y-1">
            <Button variant="ghost" className="w-full justify-start font-semibold text-brand" asChild>
              <DrawerClose asChild>
                <Link href="/deals">{t("deals")}</Link>
              </DrawerClose>
            </Button>
            {categories
              .flatMap((parent) => [
                { ...parent, href: `/category/${parent.slug}`, top: true },
                ...parent.children.map((child) => ({ ...child, href: `/category/${parent.slug}/${child.slug}`, top: false })),
              ])
              .map((x) => (
                <Button variant="ghost" className={x.top ? "w-full justify-start font-medium" : "w-full justify-start pl-8"} key={x.href} asChild>
                  <DrawerClose asChild>
                    <Link href={x.href}>
                      {categoryName(x.slug, x.name, locale)} ({x.count})
                    </Link>
                  </DrawerClose>
                </Button>
              ))}
          </div>
          <div className="mt-4 border-t pt-4">
            <Suspense>
              <LanguageSwitcher />
            </Suspense>
          </div>
        </DrawerHeader>
      </DrawerContent>
    </Drawer>
  );
};

export default CategoryDrawer;
