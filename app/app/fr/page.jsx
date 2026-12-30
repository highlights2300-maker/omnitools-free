import Link from "next/link";
import LogoMark from "../components/Logo";
import HomeSearch from "./HomeSearch";
import { CATEGORIES, TOOL_CATEGORY, HOME_IMAGE, socialMeta } from "../lib/site-meta";
import { TOOL_CATALOG } from "../lib/related-tools";
import { FR_TOOLS } from "../lib/i18n/fr-tools.mjs";
import { CATEGORY_FR, t } from "../lib/i18n/ui.mjs";
import { alternatesFor, localePath } from "../lib/i18n/index.mjs";

const title = "QuickZeta — Outils gratuits en ligne, sans envoi de fichiers";
const description = "45 outils gratuits pour les documents, les images et l’activité professionnelle, qui fonctionnent dans votre navigateur. Sans compte, sans envoi de fichiers.";
export const metadata = {
  title, description, alternates: alternatesFor("/", "fr"),
  ...socialMeta({ title, description, path: "/fr", image: HOME_IMAGE.image, imageAlt: HOME_IMAGE.imageAlt, locale: "fr" }),
};

export default function FrenchHome() {
  const groups = Object.keys(CATEGORIES).map((id) => ({
    id, href: localePath("fr", CATEGORIES[id].href), name: CATEGORY_FR[id].name, desc: CATEGORY_FR[id].desc,
    tools: Object.keys(TOOL_CATALOG).filter((s) => TOOL_CATEGORY[s] === id).map((s) => ({ href: localePath("fr", TOOL_CATALOG[s].href), name: FR_TOOLS[s].name, desc: FR_TOOLS[s].desc })),
  }));
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-900 bg-slate-950/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 md:px-8">
          <Link href="/fr" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-slate-950"><LogoMark className="h-4 w-4" /></div>
            <span className="text-base font-black tracking-tight text-slate-50">Quick<span className="text-amber-400">Zeta</span></span>
          </Link>
          <nav aria-label={t("fr", "nav.language")}><Link href="/" hrefLang="en" lang="en" className="rounded px-2 py-1 text-xs text-slate-400 hover:bg-slate-900 hover:text-slate-100">{t("fr", "nav.switchToEnglish")}</Link></nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">
        <h1 className="mb-6 text-2xl font-black tracking-tight text-slate-50 sm:text-3xl">{t("fr", "home.title")}</h1>
        <HomeSearch groups={groups} placeholder={t("fr", "home.search")} noResults={t("fr", "home.noResults")} />
        <footer className="mt-16 border-t border-slate-900 pt-6 text-center text-[11px] text-slate-600">
          <nav className="mb-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-slate-500">
            {[["/about", "nav.about"], ["/guides", "nav.guides"], ["/faq", "nav.faq"], ["/privacy", "nav.privacy"], ["/terms", "nav.terms"], ["/contact", "nav.contact"], ["/open-source", "nav.openSource"]].map(([href, key]) => (
              <Link key={href} href={href} className="hover:text-slate-300">{t("fr", key)} {t("fr", "legal.english")}</Link>
            ))}
          </nav>
          {t("fr", "brand.tagline")}
        </footer>
      </main>
    </div>
  );
}
