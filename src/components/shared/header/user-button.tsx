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
      <Link href="/sign-in" className="flex items-center gap-1.5 p-1 hover:underline">
        <UserIcon aria-hidden className="size-5" />
        <span className="sr-only sm:not-sr-only">{t("signIn")}</span>
      </Link>
    );

  const firstInitial =
    session.user?.name?.trim().charAt(0).toUpperCase() ||
    session.user?.email?.trim().charAt(0).toUpperCase() ||
    "U";

  return (
    <div className="flex gap-2 items-center">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("userMenu")}
            className="size-8 shrink-0 rounded-full bg-secondary text-sm font-medium"
          >
            {firstInitial}
          </Button>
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
