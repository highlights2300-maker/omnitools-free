// Shared page chrome. Keys must exist in BOTH languages (checked by tests/i18n.test.mjs).
export const UI = {
  en: {
    "brand.tagline": "QuickZeta — no accounts and no file uploads. Your files and text stay on your own device.",
    "nav.home": "Home", "nav.allTools": "All tools", "nav.about": "About", "nav.guides": "Guides", "nav.faq": "FAQ", "nav.privacy": "Privacy Policy",
    "nav.terms": "Terms", "nav.contact": "Contact", "nav.openSource": "Open-source notices", "nav.breadcrumb": "Breadcrumb", "nav.language": "Language", "nav.switchToFrench": "Français", "nav.switchToEnglish": "English",
    "badge.noAccount": "No account needed", "badge.local": "Processed locally", "badge.instant": "Instant results",
    "section.related": "Related tools", "section.faq": "Frequently asked questions", "section.how": "Using it", "section.privacy": "Nothing leaves your device",
    "home.title": "45 free tools that run entirely on your own device", "home.search": "Search tools — e.g. invoice, compress, pdf…", "home.noResults": "No tool matches that search.",
    "home.categories": "Categories", "home.allTools": "All tools",
    "notice.englishUi": "The controls of this tool are currently shown in English. The page around it is in French.",
    "notice.englishOnly": "This page is only available in English.",
    "legal.english": "(in English)",
  },
  fr: {
    "brand.tagline": "QuickZeta — aucun compte et aucun envoi de fichier. Vos fichiers et vos textes restent sur votre appareil.",
    "nav.home": "Accueil", "nav.allTools": "Tous les outils", "nav.about": "À propos", "nav.guides": "Guides", "nav.faq": "FAQ", "nav.privacy": "Politique de confidentialité",
    "nav.terms": "Conditions", "nav.contact": "Contact", "nav.openSource": "Mentions open source", "nav.breadcrumb": "Fil d’Ariane", "nav.language": "Langue", "nav.switchToFrench": "Français", "nav.switchToEnglish": "English",
    "badge.noAccount": "Aucun compte requis", "badge.local": "Traitement local", "badge.instant": "Résultat immédiat",
    "section.related": "Outils associés", "section.faq": "Questions fréquentes", "section.how": "Mode d’emploi", "section.privacy": "Rien ne quitte votre appareil",
    "home.title": "45 outils gratuits qui fonctionnent entièrement sur votre appareil", "home.search": "Rechercher un outil — par ex. facture, compresser, pdf…", "home.noResults": "Aucun outil ne correspond à cette recherche.",
    "home.categories": "Catégories", "home.allTools": "Tous les outils",
    "notice.englishUi": "Les commandes de cet outil sont pour l’instant affichées en anglais. La page qui les entoure est en français.",
    "notice.englishOnly": "Cette page n’est disponible qu’en anglais.",
    "legal.english": "(en anglais)",
  },
};
export const CATEGORY_FR = {
  "document-desk": { name: "Bureau des documents", desc: "Fusionner, découper, organiser, compresser et signer des PDF et autres documents." },
  "media-studio": { name: "Studio multimédia", desc: "Images, vidéo et audio : compresser, convertir, recadrer, découper et transcrire." },
  "business-kits": { name: "Outils pour entreprises", desc: "Factures, devis, reçus, propositions, contrats et cartes de visite prêts à imprimer." },
  "quick-calculators": { name: "Calculatrices rapides", desc: "Pourcentages, pourboires, âges, conversions d’unités et feuilles de temps, avec des montants exacts." },
  "everyday-tools": { name: "Outils du quotidien", desc: "Mots de passe, JSON, texte, couleurs, minuteurs et enregistrement d’écran." },
};
export const t = (locale, key) => (UI[locale] && UI[locale][key]) ?? UI.en[key] ?? key;
