import { useLocale, useTranslations } from "next-intl";
import { formatCurrency, type SiteLocale } from "@/lib/utils";

/**
 * The "was" price next to a reduced price. Under the Omnibus rule it is the
 * lowest price of the 30 days before the reduction, and the page says so.
 */
const SalePrice = ({ wasPrice, explain = false }: { wasPrice: number; explain?: boolean }) => {
  const t = useTranslations("Product");
  const locale = useLocale() as SiteLocale;
  const was = formatCurrency(wasPrice, locale);

  return (
    <span className="text-sm text-muted-foreground">
      <span className="sr-only">{t("wasPriceLabel", { price: was })}</span>
      <s aria-hidden>{was}</s>
      {explain && <span className="block text-xs">{t("lowestPrice30")}</span>}
    </span>
  );
};

export default SalePrice;
