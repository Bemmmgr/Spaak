import { useTranslations } from "next-intl";
import Footer from "@/components/footer";
import Header from "@/components/shared/header";

// Store pages show live prices, stock and carts, so they render per request
// (this also keeps the build from needing a database connection)
export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const t = useTranslations("Header");
  return (
    <div className="flex min-h-screen flex-col">
      {/* First stop for keyboard users: jump past the header and category links */}
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t("skipToContent")}
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 wrapper outline-none">
        {children}
      </main>
      <Footer />
    </div>
  );
}
