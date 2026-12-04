import { defineRouting } from "next-intl/routing";

// Customer pages live under /nl and /en; Dutch is the default. The admin
// area, API routes and /unauthorized stay outside the locale segment.
export const routing = defineRouting({
  locales: ["nl", "en"],
  defaultLocale: "nl",
  localePrefix: "always",
});

export type Locale = (typeof routing.locales)[number];
