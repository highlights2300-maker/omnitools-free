"use client";
import { usePathname } from "next/navigation";
import { toolText } from "./tool-ui.mjs";
import { localeOfPath } from "./index.mjs";

/** Returns { t, locale } for a tool widget. The language comes from the URL (/fr/...), so server and client always agree. */
export function useToolText(slug) {
  const locale = localeOfPath(usePathname() || "/");
  const dict = toolText(slug, locale);
  return { locale, t: (key, vars) => (dict[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m)) };
}
