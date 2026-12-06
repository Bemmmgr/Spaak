import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { APP_NAME } from "@/lib/constants";
import Logo from "@/components/shared/brand/logo";
import CategoryDrawer from "./category-drawer";
import CategoryNav from "./category-nav";
import Search from "./search";
import LanguageSwitcher from "./language-switcher";
import UserButton from "./user-button";
import CartLink from "./cart-link";

const Header = async () => {
  const t = await getTranslations("Header");
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 md:px-10">
        <div className="flex items-center gap-2">
          <div className="md:hidden">
            <CategoryDrawer />
          </div>
          <Link href="/" aria-label={t("logo", { app: APP_NAME })} className="rounded-sm">
            <Logo />
          </Link>
        </div>

        <div className="order-last w-full md:order-none md:w-auto md:flex-1">
          <Search />
        </div>

        <div className="ml-auto flex items-center gap-2 text-sm sm:gap-4">
          <Link href="/deals" className="hidden font-semibold text-brand hover:underline sm:block">
            {t("deals")}
          </Link>
          <Suspense>
            <LanguageSwitcher />
          </Suspense>
          <UserButton />
          <CartLink />
        </div>
      </div>
      <CategoryNav />
    </header>
  );
};

export default Header;
