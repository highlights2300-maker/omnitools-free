import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TOOL_CATALOG, RELATED_TOOLS } from "../lib/related-tools";
import { t } from "../lib/i18n/ui.mjs";
import { FR_TOOLS } from "../lib/i18n/fr-tools.mjs";
import { localePath } from "../lib/i18n/index.mjs";

export default function RelatedTools({ currentTool, locale = "en" }) {
  const relatedIds = RELATED_TOOLS[currentTool] || [];
  const tools = relatedIds.map((id) => (TOOL_CATALOG[id] ? { id, ...TOOL_CATALOG[id], ...(locale === "fr" && FR_TOOLS[id] ? { name: FR_TOOLS[id].name, desc: FR_TOOLS[id].desc } : {}) } : null)).filter(Boolean);

  if (!tools.length) return null;

  return (
    <section data-related-tools className="mt-12 border-t border-slate-900 pt-8">
      <h2 className="mb-4 text-lg font-semibold text-slate-100">{t(locale, "section.related")}</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <Link
            key={tool.href}
            href={localePath(locale, tool.href)}
            className="group flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3.5 transition hover:border-amber-400/30 hover:bg-slate-900"
          >
            <div>
              <p className="text-sm font-semibold text-slate-100">{tool.name}</p>
              <p className="mt-0.5 text-xs text-slate-500">{tool.desc}</p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-amber-400" />
          </Link>
        ))}
      </div>
    </section>
  );
}
