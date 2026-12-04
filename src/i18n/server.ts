import "server-only";
import { getLocale } from "next-intl/server";
import { redirect } from "./navigation";

/** Redirect from a Server Component to a path in the current language. */
export async function redirectLocalized(href: string): Promise<never> {
  return redirect({ href, locale: await getLocale() });
}
