"use client";

import React from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  {
    title: "Overview",
    href: "/admin/overview",
  },
  {
    title: "Products",
    href: "/admin/products",
  },
  {
    title: "Orders",
    href: "/admin/orders",
  },
  {
    title: "Stock",
    href: "/admin/stock",
  },
  {
    title: "Coupons",
    href: "/admin/coupons",
  },
  {
    title: "Withdrawals",
    href: "/admin/withdrawals",
  },
  {
    title: "Users",
    href: "/admin/users",
  },
];

const MainNav = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) => {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className={cn("flex items-center gap-5 overflow-x-auto lg:gap-6", className)} {...props}>
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={pathname.startsWith(item.href) ? "page" : undefined}
          className={cn(
            "shrink-0 py-1 text-sm font-medium transition-colors hover:text-foreground",
            pathname.startsWith(item.href)
              ? "underline decoration-brand decoration-2 underline-offset-[10px]"
              : "text-muted-foreground",
          )}
        >
          {item.title}
        </Link>
      ))}
    </nav>
  );
};

export default MainNav;
