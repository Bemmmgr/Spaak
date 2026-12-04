import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "./ui/button";

// search page: view all products button
const ViewAllProductsButton = () => {
  const t = useTranslations("Home");
  return (
    <div className="flex justify-center items-center my-8">
      <Button asChild className="px-8 py-4 text-lg font-semibold">
        <Link href="/search">{t("viewAll")}</Link>
      </Button>
    </div>
  );
};

export default ViewAllProductsButton;
