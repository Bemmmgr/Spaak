import { cn } from "@/lib/utils";

export type RouteNodeState = "done" | "active" | "todo";

// A numbered junction, like the knooppunt signs along Dutch cycle routes
const RouteNode = ({ n, state = "done", className }: { n: number; state?: RouteNodeState; className?: string }) => (
  <span
    aria-hidden
    className={cn(
      "flex size-8 shrink-0 items-center justify-center rounded-full border-2 font-mono text-[13px] font-medium",
      state === "todo" ? "border-border bg-background text-muted-foreground" : "border-brand bg-brand text-brand-foreground",
      className,
    )}
  >
    {String(n).padStart(2, "0")}
  </span>
);

// The stretch of route between two junctions; solid once travelled
export const RouteLine = ({ travelled, className }: { travelled: boolean; className?: string }) => (
  <span
    aria-hidden
    className={cn("h-0 flex-1 border-t-2", travelled ? "border-solid border-brand" : "border-dashed border-border", className)}
  />
);

export default RouteNode;
