import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import RouteNode, { RouteLine } from "./route-node";

const STEPS = ["cart", "shipping", "payment", "review"] as const;

// Progress through checkout as a short cycle route; `current` is the index of the active step
const CheckoutSteps = ({ current = 0, className }: { current?: number; className?: string }) => {
  const t = useTranslations("Checkout");
  return (
    <ol aria-label={t("stepsLabel")} className={cn("mb-8 flex w-full max-w-4xl items-center", className)}>
      {STEPS.map((step, index) => {
        const state = index < current ? "done" : index === current ? "active" : "todo";
        const last = index === STEPS.length - 1;
        return (
          <li
            key={step}
            aria-current={index === current ? "step" : undefined}
            className={cn("flex items-center gap-2.5 text-sm", !last && "flex-1")}
          >
            <RouteNode n={index + 1} state={state} />
            <span className={cn("whitespace-nowrap", index === current ? "font-semibold" : "hidden text-muted-foreground md:inline")}>
              {t(`steps.${step}`)}
            </span>
            {!last && <RouteLine travelled={index < current} className="mr-2.5 min-w-4" />}
          </li>
        );
      })}
    </ol>
  );
};

export default CheckoutSteps;
