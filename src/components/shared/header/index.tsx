import { getTranslations } from "next-intl/server";
import Menu from "./menu";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { APP_NAME } from "@/lib/constants";
import CategoryDrawer from "./category-drawer";
import Search from "./search";
import LanguageSwitcher from "./language-switcher";
import { Suspense } from "react";

// Header & Footer components
const Header = async () => {
  const t = await getTranslations("Header");
  return (
    <header className="w-full border-b">
      <div className="wrapper flex-between">
        <div className="flex-start">
          <CategoryDrawer />
          <Link href="/" className="flex-start ml-4" aria-label={t("logo", { app: APP_NAME })}>
            <Image
              src="/images/logo.svg"
              alt=""
              height={48}
              width={48}
              priority={true}
            />

            <span className="hidden lg:block font-bold text-2xl ml-3">
              {APP_NAME}
            </span>
          </Link>
        </div>
        <div className="hidden md:block">
          <Search />
        </div>
        <div className="flex items-center gap-2">
          <Link href="/deals" className="hidden px-2 text-sm font-medium text-destructive sm:block">
            {t("deals")}
          </Link>
          <Suspense>
            <LanguageSwitcher />
          </Suspense>
          <Menu />
        </div>
      </div>
    </header>
  );
};

export default Header;
