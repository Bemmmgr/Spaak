import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import LegalPage from "@/components/shared/legal-page";
import { legalDoc } from "@/content/legal";
import { localizedAlternates } from "@/lib/seo";
import type { SiteLocale } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SiteLocale;
  const doc = legalDoc("returns", locale);
  return { title: doc.title, description: doc.intro, alternates: localizedAlternates("/returns", locale) };
}

const ReturnsPage = async () => {
  const t = await getTranslations("Footer");
  return (
    <LegalPage page="returns">
      <Button asChild size="lg" className="mt-10">
        <Link href="/withdraw">{t("withdraw")}</Link>
      </Button>
    </LegalPage>
  );
};

export default ReturnsPage;
