// Real last-modified dates per URL, generated from git by scripts/gen-lastmod.mjs (see that file).
import lastmod from "./lib/lastmod.json";

export default function sitemap() {
  const baseUrl = "https://quickzeta.com";

  const staticPages = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" },
    { path: "/about", priority: 0.6, changeFrequency: "yearly" },
    { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.4, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.4, changeFrequency: "yearly" },
    { path: "/contact", priority: 0.4, changeFrequency: "yearly" },
    { path: "/document-desk", priority: 0.8, changeFrequency: "monthly" },
    { path: "/media-studio", priority: 0.8, changeFrequency: "monthly" },
    { path: "/business-kits", priority: 0.8, changeFrequency: "monthly" },
    { path: "/quick-calculators", priority: 0.8, changeFrequency: "monthly" },
    { path: "/everyday-tools", priority: 0.8, changeFrequency: "monthly" },
  ];

  const toolPages = [
    { path: "/tools/pdf-merger", priority: 0.9, changeFrequency: "monthly" },
    { path: "/tools/pdf-splitter", priority: 0.9, changeFrequency: "monthly" },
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

  return allPages.map((page) => ({
    url: `${baseUrl}${page.path}`,
    // Only set when a real date is known; never the build time.
    ...(lastmod[page.path] ? { lastModified: lastmod[page.path] } : {}),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}
