import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
// The admin area is not translated, so it is linked without a language
import NextLink from "next/link";
import { auth } from "@/auth";
import { signOutUser } from "@/lib/actions/user.actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserIcon } from "lucide-react";

// user button & signout
const UserButton = async () => {
  const session = await auth();
  const t = await getTranslations("Header");

  if (!session)
    return (
      <Link href="/sign-in" className="flex flex-col items-center gap-1 px-1 text-[11px] leading-none font-medium hover:underline">
        <UserIcon aria-hidden className="size-5" />
        <span className="sr-only sm:not-sr-only">{t("signIn")}</span>
      </Link>
    );

  const firstName = session.user?.name?.trim().split(/\s+/)[0] || t("account");

  return (
    <div className="flex gap-2 items-center">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`${t("userMenu")}: ${firstName}`}
            className="flex flex-col items-center gap-1 rounded-md px-1 text-[11px] leading-none font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground"
          >
            <UserIcon aria-hidden className="size-5" />
            <span className="hidden max-w-20 truncate sm:inline">{firstName}</span>
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <div className="text-sm font-medium leading-none">
                {session.user?.name}
              </div>

              <div className="text-sm text-muted-foreground leading-none">
                {session.user?.email}
              </div>
            </div>
          </DropdownMenuLabel>

          <DropdownMenuItem>
            <Link href="/user/profile" className="w-full">
              {t("profile")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Link href="/user/orders" className="w-full">
              {t("orders")}
            </Link>
          </DropdownMenuItem>

          {/* admin item */}
          {session?.user?.role === "admin" && (
            <DropdownMenuItem>
              <NextLink href="/admin/overview" className="w-full">
                {t("admin")}
              </NextLink>
            </DropdownMenuItem>
          )}

          <DropdownMenuItem className="p-0 mb-1">
            <form action={signOutUser} className="w-full">
              <Button
                className="w-full py-4 px-2 h-4 justify-start"
                variant="ghost"
              >
                {t("signOut")}
              </Button>
            </form>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default UserButton;
