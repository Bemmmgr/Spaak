import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "./locales";

// Customer pages live under /nl and /en; Dutch is the default. The admin
// area, API routes and /unauthorized stay outside the locale segment.
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
});

export type Locale = (typeof routing.locales)[number];
