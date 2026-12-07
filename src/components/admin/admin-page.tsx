import Link from "next/link";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Title, one line of context and the page's actions; the same on every admin page. */
export const AdminPageHeader = ({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) => (
  <div className="flex flex-wrap items-end justify-between gap-4">
    <div className="space-y-1">
      <h1 className="h2-bold">{title}</h1>
      {description && <div className="text-sm text-muted-foreground">{description}</div>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

/** One white surface for a list or a form. No inner title bar: the page header names it. */
export const AdminPanel = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn("overflow-hidden rounded-2xl border bg-card", className)}>{children}</div>
);

/** Empty list message inside a panel */
export const AdminEmpty = ({ children }: { children: React.ReactNode }) => (
  <p className="p-6 text-sm text-muted-foreground">{children}</p>
);

/** Shows the active search text with a way to clear it */
export const SearchFilter = ({ text, clearHref }: { text: string; clearHref: string }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-input bg-card px-3 py-1 text-foreground">
    Search: <span className="font-medium">{text}</span>
    <Link href={clearHref} aria-label="Clear search" className="rounded-full p-0.5 hover:bg-secondary">
      <X className="size-3.5" aria-hidden />
    </Link>
  </span>
);
