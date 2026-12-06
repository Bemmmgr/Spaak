import { useLocale } from "next-intl";
import { cn, formatCurrency, type SiteLocale } from "@/lib/utils";

const SIZES = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-3xl",
} as const;

/**
 * A price in the site's number format. A reduced price sits on the yellow
 * price tag; the struck-through earlier price is shown next to it by SalePrice.
 */
const ProductPrice = ({
  value,
  sale = false,
  size = "md",
  className,
}: {
  value: number;
  sale?: boolean;
  size?: keyof typeof SIZES;
  className?: string;
}) => {
  const locale = useLocale() as SiteLocale;
  return (
    <span
      className={cn(
        "tabular inline-block leading-tight",
        SIZES[size],
        sale ? "rounded-sm bg-tag px-2 py-0.5 font-bold text-tag-foreground" : "font-semibold",
        className,
      )}
    >
      {formatCurrency(value, locale)}
    </span>
  );
};

export default ProductPrice;
