import { useTranslations } from "next-intl";
import { APP_NAME } from "@/lib/constants";
import { Link } from "@/i18n/navigation";
import Logo from "@/components/shared/brand/logo";

const Footer = () => {
  const t = useTranslations("Footer");
  const link = "hover:underline underline-offset-4";
  return (
    <footer className="mt-16 bg-inverse text-inverse-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-[1.5fr_1fr_1fr] md:px-10">
        <div className="space-y-4">
          <Logo wheelClassName="text-inverse-foreground" />
          <p className="max-w-sm text-sm text-inverse-muted">{t("demo", { app: APP_NAME })}</p>
        </div>

        <nav aria-labelledby="footer-shop">
          <h2 id="footer-shop" className="mb-3 text-xl font-semibold">
            {t("shop")}
          </h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/search" className={link}>
                {t("allProducts")}
              </Link>
            </li>
            <li>
              <Link href="/deals" className={link}>
                {t("deals")}
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-service">
          <h2 id="footer-service" className="mb-3 text-xl font-semibold">
            {t("service")}
          </h2>
          <ul className="space-y-3 text-sm">
            <li>
              <Link href="/user/orders" className={link}>
                {t("myOrders")}
              </Link>
            </li>
            <li>
              <Link href="/returns" className={link}>
                {t("returns")}
              </Link>
            </li>
            <li>
              {/* The statutory withdrawal function: on every page, in its prescribed wording */}
              <Link
                href="/withdraw"
                className="inline-flex rounded-full border border-inverse-foreground/70 px-4 py-2 font-medium hover:bg-inverse-foreground hover:text-inverse"
              >
                {t("withdraw")}
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-inverse-foreground/15">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-5 text-xs text-inverse-muted md:flex-row md:justify-between md:px-10">
          <p>{t("payments")}</p>
          <nav aria-label={t("legal")} className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/terms" className={link}>
              {t("terms")}
            </Link>
            <Link href="/privacy" className={link}>
              {t("privacy")}
            </Link>
            <span>{t("photos")}</span>
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
