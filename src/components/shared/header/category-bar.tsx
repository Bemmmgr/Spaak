"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, MenuIcon } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type MenuCategory = { slug: string; name: string; children: { slug: string; name: string }[] };

type Props = {
  categories: MenuCategory[];
  /** Top-level slugs shown as direct links beside the menu button */
  shortcuts: string[];
  labels: { all: string; deals: string; nav: string };
  /** Right end of the bar (the language switch) */
  children?: React.ReactNode;
};

// Second header row on wide screens: an "all categories" panel, offers and a few shortcuts.
// The panel is a disclosure (button plus region), so Tab walks through its links in order.
const CategoryBar = ({ categories, shortcuts, labels, children }: Props) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const underline = "underline decoration-brand decoration-2 underline-offset-[10px]";
  const close = () => setOpen(false);

  return (
    <nav aria-label={labels.nav} className="relative hidden md:block">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-5 pb-3 text-sm md:px-10">
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls="category-panel"
          onClick={() => setOpen((value) => !value)}
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 font-medium text-primary-foreground hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          <MenuIcon aria-hidden className="size-4" />
          {labels.all}
          <ChevronDown aria-hidden className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
        <Link href="/deals" className={cn("font-semibold text-brand hover:underline", active("/deals") && underline)}>
          {labels.deals}
        </Link>
        {shortcuts.map((slug) => {
          const category = categories.find((c) => c.slug === slug);
          if (!category) return null;
          const href = `/category/${slug}`;
          return (
            <Link key={slug} href={href} aria-current={active(href) ? "page" : undefined} className={cn("hover:underline", active(href) && underline)}>
              {category.name}
            </Link>
          );
        })}
        <div className="ml-auto">{children}</div>
      </div>

      <div
        id="category-panel"
        ref={panel}
        hidden={!open}
        className="absolute inset-x-0 top-full z-40 border-y bg-card shadow-lg"
      >
        <ul className="mx-auto grid max-w-7xl grid-cols-3 gap-x-8 gap-y-7 px-5 py-7 md:px-10 lg:grid-cols-5">
          {categories.map((category) => (
            <li key={category.slug}>
              <Link href={`/category/${category.slug}`} onClick={close} className="font-semibold hover:underline">
                {category.name}
              </Link>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {category.children.map((child) => (
                  <li key={child.slug}>
                    <Link href={`/category/${category.slug}/${child.slug}`} onClick={close} className="hover:text-foreground hover:underline">
                      {child.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

export default CategoryBar;
