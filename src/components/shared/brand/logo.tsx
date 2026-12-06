import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

// A wheel with spokes, drawn in the brand colour (or the current colour on dark bands)
export const SpokeWheel = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 34 34" fill="none" stroke="currentColor" aria-hidden className={cn("size-7", className)}>
    <circle cx="17" cy="17" r="14" strokeWidth="2.4" />
    <circle cx="17" cy="17" r="2.6" fill="currentColor" strokeWidth="2.4" />
    <path d="M17 3v28M3 17h28M7.1 7.1l19.8 19.8M26.9 7.1 7.1 26.9" strokeWidth="1.4" />
  </svg>
);

// Wheel plus wordmark; the link and its label are left to the caller
const Logo = ({ className, wheelClassName }: { className?: string; wheelClassName?: string }) => (
  <span className={cn("flex items-center gap-2 font-heading text-[28px] font-bold leading-none tracking-wide", className)}>
    <SpokeWheel className={cn("text-brand", wheelClassName)} />
    {APP_NAME.toUpperCase()}
  </span>
);

export default Logo;
