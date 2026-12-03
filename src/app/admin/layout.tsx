import Link from "next/link";
import Image from "next/image";
import MainNav from "./main-nav";
import { APP_NAME } from "@/lib/constants";
import Menu from "@/components/shared/header/menu";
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
        <div className="border-b container mx-auto">
          <div className="flex items-center h-16 px-4">
            <Link href="/" className="w-22">
              <Image
                src="/images/logo.svg"
                height={48}
                width={48}
                alt={APP_NAME}
              />
            </Link>
            <MainNav className="mx-6" />
            <div className="ml-auto flex space-x-4">
              <AdminSearch />
              <Menu />
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-4 p-8 pt-6 container mx-auto">
          {children}
        </div>
      </div>
    </>
  );
}
