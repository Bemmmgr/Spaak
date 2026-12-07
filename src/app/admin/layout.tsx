import { Suspense } from "react";
import Link from "next/link";
import Logo from "@/components/shared/brand/logo";
import MainNav from "./main-nav";
import { APP_NAME } from "@/lib/constants";
import UserButton from "@/components/shared/header/user-button";
import AdminSearch from "@/components/admin/admin-search";
import { requireAdmin } from "@/lib/auth-guard";
import { isLockedDemoAccount } from "@/lib/demo";

// Admin pages read the session and the database on every request
export const dynamic = "force-dynamic";

// user layout & menu
export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Redirects non-admins; every admin read and action also checks on its own
  const admin = await requireAdmin();

  return (
    <div className="admin-area flex min-h-screen flex-col">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 md:px-10">
          <Link href="/" aria-label={`${APP_NAME} shop`} className="flex items-center gap-2">
            <Logo />
            <span className="rounded-full bg-inverse px-2 py-0.5 text-[11px] font-semibold tracking-wider text-inverse-foreground uppercase">
              Admin
            </span>
          </Link>
          <MainNav className="order-last w-full md:order-none md:w-auto" />
          <div className="ml-auto flex items-center gap-5 text-sm">
            <Suspense>
              <AdminSearch />
            </Suspense>
            <UserButton />
          </div>
        </div>
      </header>

      {isLockedDemoAccount(admin) && (
        <p className="bg-tag px-5 py-2 text-center text-sm text-tag-foreground">
          Shared demo account: changes to products and users are switched off. Shipping orders, handling returns and coupons work.
        </p>
      )}
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-5 py-8 md:px-10">{children}</main>
    </div>
  );
}
