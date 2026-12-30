// Localisation core. English is the default and lives at the site root; French lives under /fr.
// Strings are kept in plain dictionaries (ui.mjs, fr-tools.mjs, tool-ui.mjs) so a translator never has to open a component.
// tests/i18n.test.mjs enforces: same keys in both languages, no empty strings, every tool has a French entry.
export const LOCALES = ["en", "fr"];
export const DEFAULT_LOCALE = "en";
export const SITE = "https://quickzeta.com";

export const localeOfPath = (pathname = "/") => (pathname === "/fr" || pathname.startsWith("/fr/") ? "fr" : "en");
export const stripLocale = (pathname = "/") => (localeOfPath(pathname) === "fr" ? pathname.slice(3) || "/" : pathname);
export const localePath = (locale, path = "/") => (locale === "fr" ? (path === "/" ? "/fr" : "/fr" + path) : path);

/** Next.js `alternates` for a page that exists in both languages (canonical + hreflang). `path` is the English path. */
export function alternatesFor(path, locale = "en") {
  const en = SITE + (path === "/" ? "" : path), fr = SITE + localePath("fr", path);
  return { canonical: locale === "fr" ? fr : en, languages: { en, fr, "x-default": en } };
}
/** Replaces {name} placeholders. A missing variable stays visible instead of silently becoming "undefined". */
export const fmt = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
