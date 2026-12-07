"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Input } from "../ui/input";

// admin search form
const AdminSearch = () => {
  // The search goes to the list being viewed (pathname has no query string)
  const pathname = usePathname();
  const formActionUrl = pathname.includes("/admin/orders")
    ? "/admin/orders"
    : pathname.includes("/admin/users")
      ? "/admin/users"
      : "/admin/products";

  const searchParams = useSearchParams();
  const queryValue = searchParams.get("query") || "";

  return (
    <form
      key={`${formActionUrl}-${queryValue}`}
      action={formActionUrl}
      method="GET"
    >
      <Input
        type="search"
        placeholder="Search…"
        aria-label="Search"
        name="query"
        defaultValue={queryValue}
        className="h-10 rounded-full px-4 md:w-40 lg:w-72"
      />
      <button className="sr-only" type="submit">
        Search
      </button>
    </form>
  );
};

export default AdminSearch;
