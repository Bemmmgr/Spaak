import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import LegalPage from "@/components/shared/legal-page";
import { legalDoc } from "@/content/legal";
import { localizedAlternates } from "@/lib/seo";
import type { SiteLocale } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SiteLocale;
  const doc = legalDoc("privacy", locale);
  return { title: doc.title, description: doc.intro, alternates: localizedAlternates("/privacy", locale) };
}

const Page = () => <LegalPage page="privacy" />;

export default Page;
