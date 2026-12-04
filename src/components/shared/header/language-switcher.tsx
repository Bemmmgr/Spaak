"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const NAMES = { nl: "Nederlands", en: "English" } as const;

// Switches language on the same page, keeping filters and search text
const LanguageSwitcher = () => {
  const current = useLocale();
  const t = useTranslations("Header");
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const href = query ? `${pathname}?${query}` : pathname;

  return (
    <nav aria-label={t("language")} className="flex items-center gap-1 text-sm">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={href}
          locale={locale}
          lang={locale}
          hrefLang={locale}
          title={NAMES[locale]}
          aria-current={locale === current ? "true" : undefined}
          className={cn("rounded px-2 py-1 uppercase hover:bg-muted", locale === current && "font-semibold underline underline-offset-4")}
        >
          {locale}
        </Link>
      ))}
    </nav>
  );
};

export default LanguageSwitcher;
