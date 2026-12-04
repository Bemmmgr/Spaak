import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  // Pages outside /nl and /en (the admin area) are in English
  const locale = hasLocale(routing.locales, requested) ? requested : "en";
  return { locale, messages: (await import(`../../messages/${locale}.json`)).default };
});
