# French localisation

**Structure:** `app/lib/i18n/` (locales, path helpers, hreflang, UI strings, per-tool French copy for all 45 tools, translated widget labels) and routes under `/fr` (home, 5 hubs, 45 tool pages). Adding a language = add a locale to `LOCALES`, a `UI.<lc>` block, a `<lc>-tools.mjs`, and routes.

**Covered and tested (`tests/i18n.test.mjs`, `tests/i18n.e2e.mjs` 39/39 on the Next server and 39/39 on the Cloudflare static build):** FR home; accent-insensitive search; 5 hubs; all 45 pages (200, h1, title <= 60 chars, canonical, hreflang en/fr/x-default, JSON-LD `inLanguage`, no English chrome, related links, language switch round trip); sitemap alternates; no horizontal overflow at 375 px; axe (no serious/critical) on 7 pages; no CSP violations.

**Limitations (honest):**
- `<html lang>` is "en" in the server HTML (static export / shared root layout); French content is wrapped in `lang="fr"` and the effect sets `<html lang="fr">` after hydration.
- Only 2 of 45 tools (word counter, text case converter) have translated widget controls; the other 43 show an on-page notice that the controls are in English.
- Legal pages (about, FAQ, privacy, terms, contact, guides, open-source notices) are English only and labelled "(en anglais)". Open Graph images are English.
- **The French text was drafted by an AI and has not been reviewed by a native speaker.** Owner action: have a native speaker review `fr-tools.mjs` and `ui.mjs`.
