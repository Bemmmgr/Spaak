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
  return (
    <div className="flex h-screen flex-col">
      <Header />
      <main className="flex-1 wrapper">{children}</main>
      <Footer />
    </div>
  );
}
