import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

// Shown for unknown URLs and when a page calls notFound(); "/" goes to the shop in the visitor's language
const NotFound = () => {
  const t = useTranslations("NotFound");
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <Image src="/images/logo.svg" width={48} height={48} alt="" priority />
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="text-muted-foreground">{t("description")}</p>
      <Button asChild variant="outline">
        <Link href="/">{t("home")}</Link>
      </Button>
    </div>
  );
};

export default NotFound;
