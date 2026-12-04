import { auth } from "@/auth";
import createIntlMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "@/i18n/routing";
import { CART_COOKIE, CART_MAX_AGE } from "@/lib/constants";

// Runs before every page: adds the language to customer URLs, sends signed-out
// visitors of checkout and account pages to sign in, and gives each browser a
// cart id.

const intl = createIntlMiddleware(routing);

/** Paths that are not translated and keep their plain URL */
const UNLOCALIZED = /^\/(admin|api|unauthorized)(\/|$)/;

/** Customer pages that need a signed-in user, as paths after the language */
const PROTECTED = [/^\/shipping-address/, /^\/payment-method/, /^\/place-order/, /^\/user(\/|$)/, /^\/order(\/|$)/];

export const proxy = auth((request) => {
  const { pathname, search, origin } = request.nextUrl;
  let response: NextResponse;

  if (UNLOCALIZED.test(pathname)) {
    response = NextResponse.next();
  } else {
    const [, first, ...rest] = pathname.split("/");
    const locale = routing.locales.find((l) => l === first);
    const page = `/${rest.join("/")}`;

    if (locale && PROTECTED.some((path) => path.test(page)) && !request.auth) {
      const signIn = new URL(`/${locale}/sign-in`, origin);
      signIn.searchParams.set("callbackUrl", `${pathname}${search}`);
      response = NextResponse.redirect(signIn);
    } else {
      // Adds /nl or /en when it is missing, from the language cookie or the browser
      response = intl(request);
    }
  }

  if (!request.cookies.get(CART_COOKIE)) {
    response.cookies.set(CART_COOKIE, crypto.randomUUID(), {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: CART_MAX_AGE,
    });
  }
  return response;
});

export const config = {
  // Everything except API routes, Next internals and files with an extension
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
