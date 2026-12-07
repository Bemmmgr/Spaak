import type { Metadata } from "next";
import { indexingEnabled } from "@/lib/seo";
import "@/assets/styles/globals.css";
import { APP_DESCRIPTION, APP_NAME, SERVER_URL } from "@/lib/constants";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { getLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import { barlowCondensed, inter, jetbrainsMono } from "./fonts";

// root layout
export const metadata: Metadata = {
  title: {
    template: `%s | ${APP_NAME}`,
    default: APP_NAME,
  },
  description: APP_DESCRIPTION,
  metadataBase: new URL(SERVER_URL),
  // A public demo stays out of search results unless SEO_INDEXING=true
  robots: indexingEnabled() ? { index: true, follow: true } : { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      className={`${inter.variable} ${barlowCondensed.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased">
        {/* Light only for now; the colour tokens are kept in one place so a dark set can be added later */}
        <ThemeProvider attribute="class" forcedTheme="light" disableTransitionOnChange>
          <NextIntlClientProvider>
            {children}
            <Toaster />
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
