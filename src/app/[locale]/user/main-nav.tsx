"use client";

import { useTranslations } from "next-intl";

import React from "react";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";

const links = [
  { key: "profile", href: "/user/profile" },
  { key: "orders", href: "/user/orders" },
  { key: "addresses", href: "/user/addresses" },
] as const;

const MainNav = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) => {
  const pathname = usePathname();
  const t = useTranslations("Account");

  return (
    <nav
      className={cn("flex items-center space-x-4 lg:space-x-6", className)}
      {...props}
    >
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "text-sm font-medium transition-colors hover:text-primary",
            pathname.includes(item.href) ? "" : "text-muted-foreground",
          )}
        >
          {t(item.key)}
        </Link>
      ))}
    </nav>
  );
};

export default MainNav;
