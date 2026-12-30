// Translated controls for tools whose widget has been localised. A tool listed here gets its French strings through useToolText();
// a tool NOT listed keeps its English controls and the French page says so (see app/fr/tools/[slug]/page.jsx).
// Both languages must define the same keys (tests/i18n.test.mjs).
export const TOOL_UI = {
  "word-counter": {
    en: {
      textLabel: "Text to count", placeholder: "Paste or type your text here…", clear: "Clear text",
      words: "Words", characters: "Characters", noSpaces: "No spaces", sentences: "Sentences", paragraphs: "Paragraphs", readingTime: "Reading time",
      min: "min", sec: "sec",
      timesNote: "Reading time assumes 200 words per minute. Speaking time at 130 words per minute: {speak}.",
      limitsTitle: "Character limits (typical values)", limitsNote: "Platforms change their limits, so check the current rule.",
      over: "{n} over", left: "{n} left",
      limitX: "X post (standard)", limitSms: "SMS (one segment)", limitMeta: "Meta description (guideline)", limitTitle: "Page title (guideline)",
      topTitle: "Most repeated words", topEmpty: "Words that appear more than once will be listed here.", topNote: "Common English words such as “the” and “and” are left out.",
    },
    fr: {
      textLabel: "Texte à compter", placeholder: "Collez ou saisissez votre texte ici…", clear: "Effacer le texte",
      words: "Mots", characters: "Caractères", noSpaces: "Sans espaces", sentences: "Phrases", paragraphs: "Paragraphes", readingTime: "Temps de lecture",
      min: "min", sec: "s",
      timesNote: "Le temps de lecture est calculé à 200 mots par minute. Temps de parole à 130 mots par minute : {speak}.",
      limitsTitle: "Limites de caractères (valeurs courantes)", limitsNote: "Les plateformes modifient leurs limites : vérifiez la règle actuelle.",
      over: "{n} en trop", left: "{n} restants",
      limitX: "Publication X (standard)", limitSms: "SMS (un segment)", limitMeta: "Méta-description (recommandation)", limitTitle: "Titre de page (recommandation)",
      topTitle: "Mots les plus répétés", topEmpty: "Les mots qui apparaissent plusieurs fois seront listés ici.", topNote: "Les mots courants comme « le », « et » ou « de » sont ignorés.",
    },
  },
  "text-case-converter": {
    en: {
      placeholder: "Paste or type your text here…", copy: "Copy to clipboard", copied: "Copied!", clear: "Clear",
      "case.UPPERCASE": "UPPERCASE", "case.lowercase": "lowercase", "case.Title Case": "Title Case", "case.Sentence case": "Sentence case",
      "case.camelCase": "camelCase", "case.PascalCase": "PascalCase", "case.snake_case": "snake_case", "case.kebab-case": "kebab-case", "case.CONSTANT_CASE": "CONSTANT_CASE",
    },
    fr: {
      placeholder: "Collez ou saisissez votre texte ici…", copy: "Copier dans le presse-papiers", copied: "Copié !", clear: "Effacer",
      "case.UPPERCASE": "MAJUSCULES", "case.lowercase": "minuscules", "case.Title Case": "Chaque Mot En Majuscule", "case.Sentence case": "Première lettre en majuscule",
      "case.camelCase": "camelCase", "case.PascalCase": "PascalCase", "case.snake_case": "snake_case", "case.kebab-case": "kebab-case", "case.CONSTANT_CASE": "CONSTANT_CASE",
    },
  },
};
export const toolText = (slug, locale) => ({ ...(TOOL_UI[slug]?.en || {}), ...((locale === "fr" && TOOL_UI[slug]?.fr) || {}) });
