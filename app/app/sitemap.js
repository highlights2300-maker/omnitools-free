export const dynamic = "force-static";

// Real last-modified dates per URL, generated from git by scripts/gen-lastmod.mjs (see that file).
import lastmod from "./lib/lastmod.json";
import { GUIDES, GUIDES_UPDATED } from "./guides/guides-data.js";
import { localePath } from "./lib/i18n/index.mjs";

export default function sitemap() {
  const baseUrl = "https://quickzeta.com";

  const staticPages = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" },
    { path: "/about", priority: 0.6, changeFrequency: "yearly" },
    { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.4, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.4, changeFrequency: "yearly" },
    { path: "/contact", priority: 0.4, changeFrequency: "yearly" },
    { path: "/open-source", priority: 0.3, changeFrequency: "yearly" },
    { path: "/document-desk", priority: 0.8, changeFrequency: "monthly" },
    { path: "/media-studio", priority: 0.8, changeFrequency: "monthly" },
    { path: "/business-kits", priority: 0.8, changeFrequency: "monthly" },
    { path: "/quick-calculators", priority: 0.8, changeFrequency: "monthly" },
    { path: "/everyday-tools", priority: 0.8, changeFrequency: "monthly" },
    { path: "/guides", priority: 0.7, changeFrequency: "monthly" },
    ...GUIDES.map((g) => ({ path: `/guides/${g.slug}`, priority: 0.7, changeFrequency: "monthly" })),
  ];

  const toolPages = [
    { path: "/tools/pdf-merger", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/pdf-splitter", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/pdf-organizer", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/image-to-pdf", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/word-counter", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/e-signature-pad", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/file-archiver", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/pdf-compressor", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/pdf-watermarker", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/csv-json-converter", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/image-compressor", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/image-cropper", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/video-trimmer", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/audio-converter", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/qr-code-generator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/background-remover", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/meme-generator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/photo-collage-maker", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/image-format-converter", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/gif-maker", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/invoice-generator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/quote-builder", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/business-card-designer", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/contract-template-kit", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/receipt-generator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/proposal-builder", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/unit-converter", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/tip-calculator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/percentage-calculator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/age-calculator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/timesheet-calculator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/password-generator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/typing-speed-test", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/countdown-timer-stopwatch", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/text-case-converter", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/color-picker-converter", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/json-formatter", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/text-diff-checker", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/text-to-speech", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/hash-generator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/lorem-ipsum-generator", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/screen-recorder", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/video-slideshow-maker", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/audio-noise-remover", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/audio-transcriber", priority: 0.9, changeFrequency: "monthly" },
  ];

  const allPages = [...staticPages, ...toolPages];

  // Pages that exist in both languages carry hreflang alternates, and the French pages are listed as URLs of their own.
  const HUBS = new Set(["/document-desk", "/media-studio", "/business-kits", "/quick-calculators", "/everyday-tools"]);
  const bilingual = (path) => path === "/" || HUBS.has(path) || path.startsWith("/tools/");
  const entry = (page, locale) => {
    const path = locale === "fr" ? localePath("fr", page.path) : page.path;
    return {
      url: `${baseUrl}${path === "/" ? "" : path}`,
      ...(lastmod[page.path] ? { lastModified: lastmod[page.path] } : page.path.startsWith("/guides") ? { lastModified: GUIDES_UPDATED } : {}),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      ...(bilingual(page.path) ? { alternates: { languages: { en: baseUrl + (page.path === "/" ? "" : page.path), fr: baseUrl + localePath("fr", page.path) } } } : {}),
    };
  };
  return [...allPages.map((p) => entry(p, "en")), ...allPages.filter((p) => bilingual(p.path)).map((p) => entry(p, "fr"))];
}
