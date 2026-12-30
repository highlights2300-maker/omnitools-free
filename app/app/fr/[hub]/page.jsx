import { FileStack, Clapperboard, Briefcase, Calculator, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import CategoryHubShell from "../../components/CategoryHubShell";
import { CATEGORIES, TOOL_CATEGORY, socialMeta } from "../../lib/site-meta";
import { TOOL_CATALOG } from "../../lib/related-tools";
import { FR_TOOLS } from "../../lib/i18n/fr-tools.mjs";
import { CATEGORY_FR } from "../../lib/i18n/ui.mjs";
import { alternatesFor } from "../../lib/i18n/index.mjs";

const ICONS = {
  "document-desk": [FileStack, "bg-sky-400/10 text-sky-400"], "media-studio": [Clapperboard, "bg-violet-400/10 text-violet-400"],
  "business-kits": [Briefcase, "bg-emerald-400/10 text-emerald-400"], "quick-calculators": [Calculator, "bg-rose-400/10 text-rose-400"],
  "everyday-tools": [Sparkles, "bg-amber-400/10 text-amber-400"],
};
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(CATEGORIES).map((hub) => ({ hub }));

export async function generateMetadata({ params }) {
  const { hub } = await params;
  const c = CATEGORY_FR[hub];
  if (!c) return {};
  const title = `${c.name} : outils gratuits | QuickZeta`;
  return { title, description: `${c.desc} Gratuit, sans inscription, dans votre navigateur.`, alternates: alternatesFor(`/${hub}`, "fr"),
    ...socialMeta({ title, description: c.desc, path: `/fr/${hub}`, image: CATEGORIES[hub].image, imageAlt: CATEGORIES[hub].imageAlt, locale: "fr" }) };
}

export default async function FrenchHub({ params }) {
  const { hub } = await params;
  const c = CATEGORY_FR[hub];
  if (!c) notFound();
  const [Icon, accent] = ICONS[hub];
  const tools = Object.keys(TOOL_CATALOG).filter((id) => TOOL_CATEGORY[id] === hub).map((id) => ({ href: TOOL_CATALOG[id].href, name: FR_TOOLS[id].name, desc: FR_TOOLS[id].desc }));
  return (
    <CategoryHubShell locale="fr" englishPath={`/${hub}`} title={c.name} subtitle={c.desc} icon={Icon} accentClass={accent} tools={tools}>
      <p>Chaque outil de cette catégorie fonctionne dans votre navigateur : vos fichiers et vos textes ne sont pas envoyés à QuickZeta. Quelques outils téléchargent du code ou un modèle au premier usage ; cela est précisé sur leur page.</p>
    </CategoryHubShell>
  );
}
