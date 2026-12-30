import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, Zap } from "lucide-react";
import LogoMark from "./Logo";
import { CATEGORIES, TOOL_CATEGORY } from "../lib/site-meta";
import ToolTracker from "./ToolTracker";
import { TOOL_CATALOG } from "../lib/related-tools";
import { t, CATEGORY_FR } from "../lib/i18n/ui.mjs";
import { FR_TOOLS } from "../lib/i18n/fr-tools.mjs";
import { localePath } from "../lib/i18n/index.mjs";

const SITE = "https://quickzeta.com";

// Structured data (JSON-LD) so search engines know each tool page is a free web app.
// Only facts that are true for every tool: free to use, runs in the browser. No ratings or reviews.
function toolJsonLd({ slug, title, description, locale = "en" }) {
  const url = `${SITE}${localePath(locale, `/tools/${slug}`)}`;
  const cat = CATEGORIES[TOOL_CATEGORY[slug]];
  const toolName = (locale === "fr" ? FR_TOOLS[slug]?.name : TOOL_CATALOG[slug]?.name) || title;
  const catName = locale === "fr" ? CATEGORY_FR[TOOL_CATEGORY[slug]]?.name : cat?.name;
  const home = SITE + (locale === "fr" ? "/fr" : "");
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: title,
      url,
      description,
      inLanguage: locale,
      applicationCategory: cat?.appCategory || "UtilitiesApplication",
      operatingSystem: "Any (runs in browser)",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@type": "Organization", name: "QuickZeta", url: SITE },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t(locale, "nav.home"), item: home },
        ...(cat ? [{ "@type": "ListItem", position: 2, name: catName, item: `${SITE}${localePath(locale, cat.href)}` }] : []),
        { "@type": "ListItem", position: cat ? 3 : 2, name: toolName, item: url },
      ],
    },
  ];
}

// Visible breadcrumb that matches the BreadcrumbList above: Home > Category > Tool.
export function Breadcrumbs({ slug, locale = "en" }) {
  const cat = CATEGORIES[TOOL_CATEGORY[slug]];
  const toolName = locale === "fr" ? FR_TOOLS[slug]?.name : TOOL_CATALOG[slug]?.name;
  const catName = locale === "fr" ? CATEGORY_FR[TOOL_CATEGORY[slug]]?.name : cat?.name;
  if (!toolName) return null;
  return (
    <nav aria-label={t(locale, "nav.breadcrumb")} className="no-print mb-3 text-xs text-slate-500">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <li>
          <Link href={localePath(locale, "/")} className="hover:text-slate-300">{t(locale, "nav.home")}</Link>
        </li>
        {cat && (
          <>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={localePath(locale, cat.href)} className="hover:text-slate-300">{catName}</Link>
            </li>
          </>
        )}
        <li aria-hidden="true">/</li>
        <li aria-current="page" className="text-slate-300">{toolName}</li>
      </ol>
    </nav>
  );
}

// FAQPage structured data built from the very same items shown on the page, word for word.
export function FaqJsonLd({ items }) {
  if (!items?.length) return null;
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function ToolJsonLd({ slug, title, description, locale = "en" }) {
  return (
    <script
      type="application/ld+json"
      // "<" is escaped so the JSON can never close the script tag early.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(toolJsonLd({ slug, title, description, locale })).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export default function ToolPageShell({ title, subtitle, badges, children, article, slug, description, locale = "en", englishPath }) {
  const L = (k) => t(locale, k);
  // The path of the English version of this page, used by the language switch (tool pages: /tools/<slug>).
  const enPath = englishPath || (slug ? `/tools/${slug}` : "/");
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {slug && <ToolJsonLd slug={slug} title={title} description={description} locale={locale} />}
      {slug && <ToolTracker slug={slug} />}
      <header className="no-print border-b border-slate-900 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 md:px-8">
          <Link href={localePath(locale, "/")} className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
              <LogoMark className="h-4 w-4" />
            </div>
            <span className="text-base font-black tracking-tight text-slate-50">
              Quick<span className="text-amber-400">Zeta</span>
            </span>
          </Link>
          <nav aria-label={L("nav.language")} className="flex items-center gap-1 text-xs">
            {locale === "fr"
              ? <Link href={enPath} hrefLang="en" lang="en" className="rounded px-2 py-1 text-slate-400 hover:bg-slate-900 hover:text-slate-100">{L("nav.switchToEnglish")}</Link>
              : slug && FR_TOOLS[slug] && <Link href={localePath("fr", enPath)} hrefLang="fr" lang="fr" className="rounded px-2 py-1 text-slate-400 hover:bg-slate-900 hover:text-slate-100">{L("nav.switchToFrench")}</Link>}
          </nav>
          <Link
            href={localePath(locale, "/")}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-400 transition hover:bg-slate-900 hover:text-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
            {L("nav.allTools")}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">
        {slug && <Breadcrumbs slug={slug} locale={locale} />}
        <div className="mb-6">
          <h1 className="text-2xl font-black tracking-tight text-slate-50 sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl text-sm text-slate-400">{subtitle}</p>}
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-mono text-slate-500">
            {(
              badges || [
                { icon: ShieldCheck, text: L("badge.noAccount"), color: "text-emerald-400" },
                { icon: Lock, text: L("badge.local"), color: "text-sky-400" },
                { icon: Zap, text: L("badge.instant"), color: "text-amber-400" },
              ]
            ).map(({ icon: Icon, text, color }) => (
              <span
                key={text}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 px-3 py-1"
              >
                <Icon className={`h-3 w-3 ${color}`} />
                {text}
              </span>
            ))}
          </div>
        </div>

        {children}

        {article && (
          <article className="no-print mt-16 max-w-3xl space-y-8 border-t border-slate-900 pt-10 text-sm leading-relaxed text-slate-300">
            {article}
          </article>
        )}

        <footer className="no-print mt-12 border-t border-slate-900 pt-6 text-center text-[11px] text-slate-600">
          <nav className="mb-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-slate-500">
            {[["/about", "nav.about"], ["/guides", "nav.guides"], ["/faq", "nav.faq"], ["/privacy", "nav.privacy"], ["/terms", "nav.terms"], ["/contact", "nav.contact"], ["/open-source", "nav.openSource"]].map(([href, key]) => (
              <Link key={href} href={href} className="hover:text-slate-300">{L(key)}{locale === "fr" ? ` ${L("legal.english")}` : ""}</Link>
            ))}
          </nav>
          {L("brand.tagline")}
        </footer>
      </main>
    </div>
  );
}

// Shared FAQ accordion block, built with native <details> so it needs no
// client-side JS and is fully crawlable/indexable as-is.
export function FaqBlock({ items, locale = "en" }) {
  return (
    <section>
      <FaqJsonLd items={items} />
      <h2 className="text-lg font-semibold text-slate-100">{t(locale, "section.faq")}</h2>
      <div className="mt-3 divide-y divide-slate-900">
        {items.map((item) => (
          <details key={item.q} className="group py-3">
            <summary className="cursor-pointer list-none text-sm font-medium text-slate-200 marker:content-none">
              <span className="mr-2 inline-block text-amber-400 transition group-open:rotate-45">+</span>
              {item.q}
            </summary>
            <p className="mt-2 pl-5 text-slate-400">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
