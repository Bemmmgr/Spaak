import { cn, LOCALE_TAGS, type SiteLocale } from "@/lib/utils";
import { CURRENCY } from "@/lib/constants";
import { useLocale } from "next-intl";

// Price with the currency symbol and cents set small, in the site's number format
const ProductPrice = ({ value, className }: { value: number; className?: string }) => {
  const locale = useLocale() as SiteLocale;
  const parts = new Intl.NumberFormat(LOCALE_TAGS[locale], { style: "currency", currency: CURRENCY }).formatToParts(value);
  const pick = (type: Intl.NumberFormatPartTypes) => parts.filter((p) => p.type === type).map((p) => p.value).join("");

  return (
    <p className={cn("text-2xl", className)}>
      <span className="sr-only">{parts.map((p) => p.value).join("")}</span>
      <span aria-hidden>
        <span className="text-xs align-super">{pick("currency")}</span>
        {pick("integer") + pick("group")}
        <span className="text-xs align-super">
          {pick("decimal")}
          {pick("fraction")}
        </span>
      </span>
    </p>
  );
};

export default ProductPrice;
