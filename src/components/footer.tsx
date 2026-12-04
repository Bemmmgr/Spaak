import { useTranslations } from "next-intl";
import { APP_NAME } from "@/lib/constants";

const Footer = () => {
  const t = useTranslations("Footer");
  return (
    <footer className="border-t">
      <div className="wrapper space-y-1 py-5 text-center text-sm text-muted-foreground">
        <p>{t("demo", { app: APP_NAME })}</p>
        <p>{t("photos")}</p>
      </div>
    </footer>
  );
};

export default Footer;
