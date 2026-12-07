import Link from "next/link";
import Logo from "@/components/shared/brand/logo";
import MainNav from "./main-nav";
import { APP_NAME } from "@/lib/constants";
import UserButton from "@/components/shared/header/user-button";
import AdminSearch from "@/components/admin/admin-search";
import { requireAdmin } from "@/lib/auth-guard";

// Admin pages read the session and the database on every request
export const dynamic = "force-dynamic";

// user layout & menu
export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Redirects non-admins; every admin read and action also checks on its own
  await requireAdmin();

  return (
    <>
      <div className="flex flex-col">
        <header className="border-b container mx-auto">
          <div className="flex items-center h-16 px-4">
            <Link href="/" aria-label={APP_NAME}>
              <Logo />
            </Link>
            <MainNav className="mx-6" />
            <div className="ml-auto flex items-center gap-4 text-sm">
              <AdminSearch />
              <UserButton />
            </div>
          </div>
        </header>

        <main className="flex-1 space-y-4 p-8 pt-6 container mx-auto">
          {children}
        </main>
      </div>
    </>
  );
}
