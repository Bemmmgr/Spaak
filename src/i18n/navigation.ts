import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Link, redirect and router that keep the current language in the URL
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
