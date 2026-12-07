"use client";

import { useSyncExternalStore } from "react";
import { Clock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { dealsRoundEnd, timeLeft } from "@/lib/deals";
import { cn, LOCALE_TAGS, type SiteLocale } from "@/lib/utils";

// A one-second clock shared by every countdown on the page
const subscribe = (tick: () => void) => {
  const timer = window.setInterval(tick, 1000);
  return () => window.clearInterval(timer);
};
const nowInSeconds = () => Math.floor(Date.now() / 1000);

const pad = (n: number) => String(n).padStart(2, "0");

// Time left in the current offers round. The server renders the end date;
// the ticking clock takes over in the browser and rolls into the next round at zero.
const DealsCountdown = ({
  roundEnd,
  className,
  tone = "light",
}: {
  /** End of the round as the server saw it (ISO), shown until the clock starts */
  roundEnd: string;
  className?: string;
  tone?: "light" | "dark";
}) => {
  const t = useTranslations("Deals");
  const locale = useLocale() as SiteLocale;
  const seconds = useSyncExternalStore(subscribe, nowInSeconds, () => null);
  const end = seconds === null ? new Date(roundEnd) : dealsRoundEnd(seconds * 1000);
  const left = seconds === null ? null : timeLeft(end, seconds * 1000);
  const endText = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Amsterdam",
  }).format(end);

  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium",
        tone === "light" ? "bg-card text-foreground ring-1 ring-border" : "bg-inverse-foreground/10 text-inverse-foreground",
        className,
      )}
    >
      <Clock aria-hidden className="size-4 text-brand" />
      <span className="sr-only">{t("endsAt", { date: endText })}</span>
      <span aria-hidden>{t("endsIn")}</span>
      <span aria-hidden className="tabular font-mono text-[13px]">
        {left === null
          ? endText
          : `${left.days}${t("dayUnit")} ${pad(left.hours)}:${pad(left.minutes)}:${pad(left.seconds)}`}
      </span>
    </p>
  );
};

export default DealsCountdown;
