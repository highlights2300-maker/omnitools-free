// Single source of truth for categories and per-page social metadata.
import { SITE_URL, CONTACT_EMAIL, SAME_AS } from "./site-config";

export const CATEGORIES = {
  "document-desk": {
    name: "Document Desk",
    href: "/document-desk",
    appCategory: "UtilitiesApplication",
    image: "/og/document-desk.png",
    imageAlt: "QuickZeta Document Desk: free PDF and document tools that run in your browser",
  },
  "media-studio": {
    name: "Media Studio",
    href: "/media-studio",
    appCategory: "UtilitiesApplication",
    image: "/og/media-studio.png",
    imageAlt: "QuickZeta Media Studio: free image, video and audio tools that run in your browser",
  },
  "business-kits": {
    name: "Business Kits",
    href: "/business-kits",
    appCategory: "BusinessApplication",
    image: "/og/business-kits.png",
    imageAlt: "QuickZeta Business Kits: free invoice, quote and contract templates that run in your browser",
  },
  "quick-calculators": {
    name: "Quick Calculators",
    href: "/quick-calculators",
    appCategory: "UtilitiesApplication",
    image: "/og/quick-calculators.png",
    imageAlt: "QuickZeta Quick Calculators: free percentage, age, tip and unit calculators",
  },
  "everyday-tools": {
    name: "Everyday Tools",
    href: "/everyday-tools",
    appCategory: "UtilitiesApplication",
    image: "/og/everyday-tools.png",
    imageAlt: "QuickZeta Everyday Tools: free password, JSON, text and timer tools that run in your browser",
  },
};

export const HOME_IMAGE = {
  image: "/og/home.png",
  imageAlt: "QuickZeta: 45 free browser-based tools. No accounts, no file uploads.",
};

// Same grouping as the homepage's own tool list.
export const TOOL_CATEGORY = {
  "pdf-merger": "document-desk", "pdf-splitter": "document-desk", "pdf-organizer": "document-desk", "image-to-pdf": "document-desk",
  "word-counter": "document-desk", "e-signature-pad": "document-desk", "file-archiver": "document-desk",
  "pdf-compressor": "document-desk", "pdf-watermarker": "document-desk", "csv-json-converter": "document-desk",

  "image-compressor": "media-studio", "image-cropper": "media-studio", "video-trimmer": "media-studio",
  "audio-converter": "media-studio", "qr-code-generator": "media-studio", "background-remover": "media-studio",
  "meme-generator": "media-studio", "photo-collage-maker": "media-studio", "image-format-converter": "media-studio",
  "gif-maker": "media-studio", "video-slideshow-maker": "media-studio", "audio-noise-remover": "media-studio",
  "audio-transcriber": "media-studio",

  "invoice-generator": "business-kits", "quote-builder": "business-kits", "business-card-designer": "business-kits",
  "contract-template-kit": "business-kits", "receipt-generator": "business-kits", "proposal-builder": "business-kits",

  "unit-converter": "quick-calculators", "tip-calculator": "quick-calculators", "percentage-calculator": "quick-calculators",
  "age-calculator": "quick-calculators", "timesheet-calculator": "quick-calculators",

  "password-generator": "everyday-tools", "typing-speed-test": "everyday-tools", "countdown-timer-stopwatch": "everyday-tools",
  "text-case-converter": "everyday-tools", "color-picker-converter": "everyday-tools", "json-formatter": "everyday-tools",
  "text-diff-checker": "everyday-tools", "text-to-speech": "everyday-tools", "hash-generator": "everyday-tools",
  "lorem-ipsum-generator": "everyday-tools", "screen-recorder": "everyday-tools",
};

// Open Graph + Twitter blocks that always agree with each other.
// `image` is a path under /public, e.g. "/og/home.png".
export function socialMeta({ title, description, path, image, imageAlt, locale = "en" }) {
  const url = `${SITE_URL}${path}`;
  const img = { url: `${SITE_URL}${image}`, width: 1200, height: 630, alt: imageAlt };
  return {
    openGraph: { title, description, url, siteName: "QuickZeta", type: "website", locale: locale === "fr" ? "fr_FR" : "en_US", images: [img] },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: img.url, alt: imageAlt }],
    },
  };
}

export function toolSocialMeta({ slug, title, description, locale = "en" }) {
  const cat = CATEGORIES[TOOL_CATEGORY[slug]];
  return socialMeta({ title, description, path: `${locale === "fr" ? "/fr" : ""}/tools/${slug}`, image: cat.image, imageAlt: cat.imageAlt, locale });
}

// Organization structured data for the homepage. Email and sameAs are included only once
// real values are set in site-config.js, so nothing made-up is ever published.
export function organizationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "QuickZeta",
    url: SITE_URL,
    logo: `${SITE_URL}/icon-512.png`,
  };
  if (CONTACT_EMAIL) data.email = CONTACT_EMAIL;
  if (SAME_AS && SAME_AS.length) data.sameAs = SAME_AS;
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
