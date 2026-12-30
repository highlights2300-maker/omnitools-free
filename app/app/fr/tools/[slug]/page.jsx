import Link from "next/link";
import { notFound } from "next/navigation";
import ToolPageShell, { FaqBlock } from "../../../components/ToolPageShell";
import RelatedTools from "../../../components/RelatedTools";
import { TOOL_SLUGS } from "../../../lib/tool-slugs.mjs";
import { FR_TOOLS, FR_PRIVACY_FAQ } from "../../../lib/i18n/fr-tools.mjs";
import { TOOL_UI } from "../../../lib/i18n/tool-ui.mjs";
import { alternatesFor } from "../../../lib/i18n/index.mjs";
import { t } from "../../../lib/i18n/ui.mjs";
import { toolSocialMeta } from "../../../lib/site-meta";
import { TOOL_CLIENTS } from "./clients";

export const dynamicParams = false;
export const generateStaticParams = () => TOOL_SLUGS.map((slug) => ({ slug }));

function seoTitle(name) {
  const full = `${name} gratuit | QuickZeta`;
  return full.length <= 60 ? full : `${name} | QuickZeta`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const c = FR_TOOLS[slug];
  if (!c) return {};
  const description = `${c.desc} Gratuit, sans inscription, traité dans votre navigateur.`;
  return {
    title: seoTitle(c.name),
    description,
    alternates: alternatesFor(`/tools/${slug}`, "fr"),
    ...toolSocialMeta({ slug, title: seoTitle(c.name), description, locale: "fr" }),
  };
}

export default async function FrenchToolPage({ params }) {
  const { slug } = await params;
  const c = FR_TOOLS[slug];
  const Client = TOOL_CLIENTS[slug];
  if (!c || !Client) notFound();
  const translatedUi = Boolean(TOOL_UI[slug]);
  const faqs = [...c.faq, FR_PRIVACY_FAQ].map(([q, a]) => ({ q, a }));
  return (
    <ToolPageShell
      slug={slug}
      locale="fr"
      title={c.name}
      subtitle={c.desc}
      description={`${c.desc} Gratuit, sans inscription, traité dans votre navigateur.`}
      article={
        <>
          <section>
            <h2 className="text-lg font-semibold text-slate-100">{c.name}</h2>
            <p className="mt-2">{c.intro}</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-100">{t("fr", "section.how")}</h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5">{c.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </section>
          {c.note && (
            <section>
              <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-slate-300">{c.note}</p>
            </section>
          )}
          <section>
            <h2 className="text-lg font-semibold text-slate-100">{t("fr", "section.privacy")}</h2>
            <p className="mt-2">
              <Link href="/privacy" className="text-amber-400 underline underline-offset-2">{t("fr", "nav.privacy")} {t("fr", "legal.english")}</Link>
            </p>
          </section>
          <FaqBlock items={faqs} locale="fr" />
          <RelatedTools currentTool={slug} locale="fr" />
        </>
      }
    >
      {!translatedUi && <p role="note" data-ui-english className="mb-3 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs text-slate-400">{t("fr", "notice.englishUi")}</p>}
      <Client />
    </ToolPageShell>
  );
}
