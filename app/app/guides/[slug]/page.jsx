import Link from "next/link";
import { notFound } from "next/navigation";
import StaticPageShell from "../../components/StaticPageShell";
import AdSlot from "../../components/AdSlot";
import { HOME_IMAGE, socialMeta } from "../../lib/site-meta";
import { TOOL_CATALOG } from "../../lib/related-tools";
import { GUIDES, guideBySlug, GUIDES_UPDATED, GUIDE_AUTHOR } from "../guides-data.js";

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const g = guideBySlug(slug);
  if (!g) return {};
  return {
    title: `${g.seoTitle || g.title} — QuickZeta`,
    description: g.description,
    alternates: { canonical: `https://quickzeta.com/guides/${g.slug}` },
    ...socialMeta({ title: g.title, description: g.description, path: `/guides/${g.slug}`, image: HOME_IMAGE.image, imageAlt: HOME_IMAGE.imageAlt }),
    keywords: null,
  };
}

export default async function GuidePage({ params }) {
  const { slug } = await params;
  const g = guideBySlug(slug);
  if (!g) notFound();
  const url = `https://quickzeta.com/guides/${g.slug}`;
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    mainEntityOfPage: url,
    dateModified: GUIDES_UPDATED,
    datePublished: GUIDES_UPDATED,
    author: { "@type": "Organization", name: GUIDE_AUTHOR.replace(/^The /, "") },
    publisher: { "@type": "Organization", name: "QuickZeta", url: "https://quickzeta.com" },
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: g.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  const others = GUIDES.filter((x) => x.slug !== g.slug).slice(0, 4);
  const ld = (o) => ({ __html: JSON.stringify(o).replace(/</g, "\\u003c") });
  return (
    <StaticPageShell eyebrow="Guide" title={g.title}>
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(article)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(faq)} />
      <p className="text-xs text-slate-500">By {GUIDE_AUTHOR} · Last reviewed {GUIDES_UPDATED}</p>
      <p className="mt-4">{g.intro}</p>
      {g.sections.map((s, i) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-lg font-semibold text-slate-100">{s.h}</h2>
          {s.p.map((t) => (
            <p key={t.slice(0, 24)} className="mt-3">{t}</p>
          ))}
          {i === 1 && <div className="mt-6"><AdSlot variant="banner" /></div>}
        </section>
      ))}
      <section className="mt-10 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="text-lg font-semibold text-slate-100">Tools used in this guide</h2>
        <ul className="mt-3 space-y-2">
          {g.tools.map((t) => (
            <li key={t}>
              <Link href={`/tools/${t}`} className="text-amber-300 underline underline-offset-2 hover:text-amber-200">{TOOL_CATALOG[t]?.name || t}</Link>
              {TOOL_CATALOG[t]?.desc ? <span className="text-slate-400"> — {TOOL_CATALOG[t].desc}</span> : null}
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-100">Frequently asked questions</h2>
        <dl className="mt-3 space-y-4">
          {g.faq.map(([q, a]) => (
            <div key={q}>
              <dt className="font-medium text-slate-200">{q}</dt>
              <dd className="mt-1 text-slate-400">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-100">More guides</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          {others.map((o) => (
            <li key={o.slug}><Link href={`/guides/${o.slug}`} className="text-amber-300 hover:text-amber-200">{o.title}</Link></li>
          ))}
          <li><Link href="/guides" className="text-amber-300 hover:text-amber-200">All guides</Link></li>
        </ul>
      </section>
      <p className="mt-8 text-xs text-slate-500">This guide is general information, not legal, tax or financial advice.</p>
    </StaticPageShell>
  );
}
