import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import LegalPage from "@/components/shared/legal-page";
import { legalDoc } from "@/content/legal";
import type { SiteLocale } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SiteLocale;
  return { title: legalDoc("terms", locale).title };
}

const Page = () => <LegalPage page="terms" />;

export default Page;
