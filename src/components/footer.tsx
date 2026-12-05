import { useTranslations } from "next-intl";
import { APP_NAME } from "@/lib/constants";
import { Link } from "@/i18n/navigation";

const Footer = () => {
  const t = useTranslations("Footer");
  return (
    <footer className="border-t">
      <div className="wrapper space-y-1 py-5 text-center text-sm text-muted-foreground">
        {/* The statutory withdrawal function: on every page, in its prescribed wording */}
        <p>
          <Link href="/withdraw" className="font-medium text-foreground underline underline-offset-4">
            {t("withdraw")}
          </Link>
        </p>
        <p>{t("demo", { app: APP_NAME })}</p>
        <p>{t("photos")}</p>
      </div>
    </footer>
  );
};

export default Footer;
