import { getLocale, getTranslations } from "next-intl/server";
import Breadcrumbs from "@/components/shared/catalog/breadcrumbs";
import { LEGAL_UPDATED, legalDoc, type LegalPageKey } from "@/content/legal";
import { LOCALE_TAGS, type SiteLocale } from "@/lib/utils";

// Shared layout for the terms, privacy and returns pages
const LegalPage = async ({ page, children }: { page: LegalPageKey; children?: React.ReactNode }) => {
  const locale = (await getLocale()) as SiteLocale;
  const t = await getTranslations("Legal");
  const doc = legalDoc(page, locale);
  const updated = new Intl.DateTimeFormat(LOCALE_TAGS[locale], { dateStyle: "long" }).format(new Date(LEGAL_UPDATED));

  return (
    <article className="mx-auto max-w-3xl pb-8">
      <Breadcrumbs items={[{ name: doc.title }]} />
      <h1 className="h1-bold mb-3">{doc.title}</h1>
      <p className="mb-6 text-sm text-muted-foreground">{t("updated", { date: updated })}</p>
      <p className="mb-10 rounded-2xl border bg-card p-5 leading-relaxed">{doc.intro}</p>
      <div className="space-y-8">
        {doc.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="text-2xl font-bold">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="max-w-prose leading-relaxed text-foreground/90">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
      {children}
    </article>
  );
};

export default LegalPage;
