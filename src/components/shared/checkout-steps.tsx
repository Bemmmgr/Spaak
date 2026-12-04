import React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

const STEPS = ["signIn", "shipping", "payment", "review"] as const;

// Progress through checkout; `current` is the index of the active step
const CheckoutSteps = ({ current = 0 }) => {
  const t = useTranslations("Checkout.steps");
  return (
    <ol className="flex-between flex-col md:flex-row space-x-2 space-y-2 mb-10">
      {STEPS.map((step, index) => (
        <React.Fragment key={step}>
          <li
            aria-current={index === current ? "step" : undefined}
            className={cn("p-2 w-56 rounded-full text-center text-sm list-none", index === current ? "bg-secondary" : "")}
          >
            {t(step)}
          </li>
          {index < STEPS.length - 1 && <hr aria-hidden className="w-16 border-t border-gray-300 mx-2" />}
        </React.Fragment>
      ))}
    </ol>
  );
};

export default CheckoutSteps;
