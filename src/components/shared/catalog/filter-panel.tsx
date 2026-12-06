"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// On phones the filters fold away behind one button so the products come first; wider screens always show them
const FilterPanel = ({ label, activeCount, children }: { label: string; activeCount: number; children: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="h-fit">
      <Button
        type="button"
        variant="outline"
        aria-expanded={open}
        aria-controls="catalog-filters"
        onClick={() => setOpen((value) => !value)}
        className="w-full md:hidden"
      >
        <SlidersHorizontal />
        {label}
        {activeCount > 0 && <span className="tabular rounded-full bg-brand px-1.5 text-xs text-brand-foreground">{activeCount}</span>}
      </Button>
      <aside id="catalog-filters" aria-label={label} className={cn("mt-4 text-sm md:mt-0 md:block", !open && "hidden")}>
        {children}
      </aside>
    </div>
  );
};

export default FilterPanel;
