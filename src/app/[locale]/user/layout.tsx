import { APP_NAME } from "@/lib/constants";
import { Link } from "@/i18n/navigation";
import Logo from "@/components/shared/brand/logo";
import UserButton from "@/components/shared/header/user-button";
import CartLink from "@/components/shared/header/cart-link";
import MainNav from "./main-nav";

// user layout & menu
export default function UserLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
              <UserButton />
              <CartLink />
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
