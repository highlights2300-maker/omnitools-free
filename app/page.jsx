"use client";

import { loadCoreUrls } from "./lib/ffmpeg-loader";
import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import LogoMark from "./components/Logo";
import { organizationJsonLd } from "./lib/site-meta";
import Link from "next/link";
import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";
import JSZip from "jszip";
import {
  TrendingUp,
  History,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  QrCode,
  FileSpreadsheet,
  Archive,
  Scissors,
  Wand2,
  Film,
  AudioWaveform,
  Captions,
  Receipt,
  PenTool,
  Briefcase,
  Pin,
  Search,
  Plus,
  Trash2,
  Printer,
  X,
  Loader2,
  CheckCircle2,
  UploadCloud,
  ArrowLeft,
  Star,
  ShieldCheck,
  Zap,
  Lock,
  FileSignature,
  Layers,
  Crop,
  FileOutput,
  BadgeCheck,
  Shrink,
  Droplet,
  FileJson,
  KeyRound,
  Keyboard,
  Timer,
  CaseSensitive,
  Pipette,
  Braces,
  GitCompare,
  Volume2,
  Hash,
  AlignLeft,
  ScreenShare,
  ImagePlus,
  LayoutGrid,
  Repeat,
  Clapperboard,
  ClipboardList,
  FileCheck2,
  Ruler,
  HandCoins,
  Percent,
  Cake,
  Clock3,
  Calculator,
  ChevronUp,
  ChevronDown,
  FileStack,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/*  Static data                                                                */
/* -------------------------------------------------------------------------- */

const CATEGORIES = [
  {
    id: "document-desk",
    name: "Document Desk",
    tagline: "Merge, convert & tidy up paperwork — nothing leaves your browser.",
    accent: "sky",
  },
  {
    id: "media-studio",
    name: "Media Studio",
    tagline: "Compress, crop & convert images, audio and video on the fly.",
    accent: "fuchsia",
  },
  {
    id: "business-kits",
    name: "Business Kits",
    tagline: "Invoices, quotes and templates for running your own show.",
    accent: "emerald",
  },
  {
    id: "quick-calculators",
    name: "Quick Calculators",
    tagline: "Everyday math — instant answers, computed right on your device.",
    accent: "rose",
  },
  {
    id: "everyday-tools",
    name: "Everyday Tools",
    tagline: "Handy utilities you'll come back to, again and again.",
    accent: "violet",
  },
];

const ACCENT_MAP = {
  sky: {
    ring: "ring-sky-400/30",
    text: "text-sky-400",
    bg: "bg-sky-400/10",
    border: "border-sky-400/20",
    dot: "bg-sky-400",
  },
  fuchsia: {
    ring: "ring-fuchsia-400/30",
    text: "text-fuchsia-400",
    bg: "bg-fuchsia-400/10",
    border: "border-fuchsia-400/20",
    dot: "bg-fuchsia-400",
  },
  emerald: {
    ring: "ring-emerald-400/30",
    text: "text-emerald-400",
    bg: "bg-emerald-400/10",
    border: "border-emerald-400/20",
    dot: "bg-emerald-400",
  },
  rose: {
    ring: "ring-rose-400/30",
    text: "text-rose-400",
    bg: "bg-rose-400/10",
    border: "border-rose-400/20",
    dot: "bg-rose-400",
  },
  violet: {
    ring: "ring-violet-400/30",
    text: "text-violet-400",
    bg: "bg-violet-400/10",
    border: "border-violet-400/20",
    dot: "bg-violet-400",
  },
};

const TOOLS = [
  // Document Desk
  {
    id: "pdf-merge",
    name: "PDF Merger",
    desc: "Combine multiple PDFs into a single file, in order.",
    icon: Layers,
    category: "document-desk",
    kind: "instant",
    href: "/tools/pdf-merger",
  },
  {
    id: "pdf-split",
    name: "PDF Splitter",
    desc: "Break a large PDF into separate single-page files.",
    icon: Scissors,
    category: "document-desk",
    kind: "instant",
    href: "/tools/pdf-splitter",
  },
  {
    id: "pdf-organize",
    name: "PDF Organiser",
    desc: "Reorder, rotate, delete and extract pages, with previews.",
    icon: LayoutGrid,
    category: "document-desk",
    kind: "instant",
    href: "/tools/pdf-organizer",
  },
  {
    id: "img-to-pdf",
    name: "Image → PDF",
    desc: "Turn JPG/PNG scans into one clean, print-ready PDF.",
    icon: FileOutput,
    category: "document-desk",
    kind: "instant",
    href: "/tools/image-to-pdf",
  },
  {
    id: "word-counter",
    name: "Word Counter",
    desc: "Instant word, character & reading-time count as you type.",
    icon: FileText,
    category: "document-desk",
    kind: "instant",
    href: "/tools/word-counter",
  },
  {
    id: "e-signature",
    name: "E-Signature Pad",
    desc: "Draw a signature and download it as a transparent PNG.",
    icon: FileSignature,
    category: "document-desk",
    kind: "instant",
    href: "/tools/e-signature-pad",
  },
  {
    id: "file-archiver",
    name: "File Archiver",
    desc: "Zip up several files into one lightweight archive.",
    icon: Archive,
    category: "document-desk",
    kind: "instant",
    href: "/tools/file-archiver",
  },
  {
    id: "pdf-compressor",
    name: "PDF Compressor",
    desc: "Shrink a PDF by re-rendering pages as optimized images.",
    icon: Shrink,
    category: "document-desk",
    kind: "instant",
    href: "/tools/pdf-compressor",
  },
  {
    id: "pdf-watermark",
    name: "PDF Watermarker",
    desc: "Stamp a diagonal text watermark across every page.",
    icon: Droplet,
    category: "document-desk",
    kind: "instant",
    href: "/tools/pdf-watermarker",
  },
  {
    id: "csv-json-converter",
    name: "CSV ⇄ JSON Converter",
    desc: "Convert spreadsheet data to JSON, or JSON back to CSV.",
    icon: FileJson,
    category: "document-desk",
    kind: "instant",
    href: "/tools/csv-json-converter",
  },

  // Media Studio
  {
    id: "img-compressor",
    name: "Image Compressor",
    desc: "Shrink photos up to 80% with barely any quality loss.",
    icon: ImageIcon,
    category: "media-studio",
    kind: "instant",
    href: "/tools/image-compressor",
  },
  {
    id: "img-cropper",
    name: "Image Cropper & Resizer",
    desc: "Crop, resize and export images to exact dimensions.",
    icon: Crop,
    category: "media-studio",
    kind: "instant",
    href: "/tools/image-cropper",
  },
  {
    id: "video-trimmer",
    name: "Video Trimmer",
    desc: "Cut clips down to the moment that matters — best for short clips.",
    icon: Video,
    category: "media-studio",
    kind: "instant",
    href: "/tools/video-trimmer",
  },
  {
    id: "audio-converter",
    name: "Audio Converter",
    desc: "Convert between MP3, WAV and OGG in your browser.",
    icon: Music,
    category: "media-studio",
    kind: "instant",
    href: "/tools/audio-converter",
  },
  {
    id: "qr-generator",
    name: "QR Code Generator",
    desc: "Generate a scannable QR code for a link, text or contact.",
    icon: QrCode,
    category: "media-studio",
    kind: "instant",
    href: "/tools/qr-code-generator",
  },
  {
    id: "bg-remover",
    name: "Background Remover",
    desc: "Lift subjects off their background with one click.",
    icon: Wand2,
    category: "media-studio",
    kind: "instant",
    href: "/tools/background-remover",
  },
  {
    id: "meme-generator",
    name: "Meme Generator",
    desc: "Drop top & bottom captions on any image in seconds.",
    icon: ImagePlus,
    category: "media-studio",
    kind: "instant",
    href: "/tools/meme-generator",
  },
  {
    id: "photo-collage",
    name: "Photo Collage Maker",
    desc: "Arrange several photos into one shareable grid layout.",
    icon: LayoutGrid,
    category: "media-studio",
    kind: "instant",
    href: "/tools/photo-collage-maker",
  },
  {
    id: "img-format-converter",
    name: "Image Format Converter",
    desc: "Convert between JPG, PNG, WebP and more, instantly.",
    icon: Repeat,
    category: "media-studio",
    kind: "instant",
    href: "/tools/image-format-converter",
  },
  {
    id: "gif-maker",
    name: "GIF Maker",
    desc: "Turn a sequence of photos into a smooth looping GIF.",
    icon: Clapperboard,
    category: "media-studio",
    kind: "instant",
    href: "/tools/gif-maker",
  },

  // Business Kits
  {
    id: "invoice-generator",
    name: "Invoice Generator",
    desc: "Build a professional invoice and print it straight to PDF.",
    icon: Receipt,
    category: "business-kits",
    kind: "invoice",
    href: "/tools/invoice-generator",
  },
  {
    id: "quote-builder",
    name: "Quote Builder",
    desc: "Put together a polished price quote for a prospective client.",
    icon: FileSpreadsheet,
    category: "business-kits",
    kind: "quote",
    href: "/tools/quote-builder",
  },
  {
    id: "business-card",
    name: "Business Card Designer",
    desc: "Design a print-ready double-sided business card.",
    icon: Briefcase,
    category: "business-kits",
    kind: "instant",
    href: "/tools/business-card-designer",
  },
  {
    id: "contract-template",
    name: "Contract Template Kit",
    desc: "Fill in a simple service-agreement template in minutes.",
    icon: PenTool,
    category: "business-kits",
    kind: "contract",
    href: "/tools/contract-template-kit",
  },
  {
    id: "receipt-generator",
    name: "Receipt Generator",
    desc: "Create a simple, printable payment receipt for a client.",
    icon: FileCheck2,
    category: "business-kits",
    kind: "receipt",
    href: "/tools/receipt-generator",
  },
  {
    id: "proposal-builder",
    name: "Proposal Builder",
    desc: "Draft a clean project proposal to send to a prospect.",
    icon: ClipboardList,
    category: "business-kits",
    kind: "proposal",
    href: "/tools/proposal-builder",
  },

  // Quick Calculators — fully real, instant, computed client-side
  {
    id: "unit-converter",
    name: "Unit Converter",
    desc: "Convert length, weight & temperature — instant, exact.",
    icon: Ruler,
    category: "quick-calculators",
    kind: "instant",
    href: "/tools/unit-converter",
  },
  {
    id: "tip-calculator",
    name: "Tip Calculator",
    desc: "Split a bill and work out the tip in a couple of taps.",
    icon: HandCoins,
    category: "quick-calculators",
    kind: "instant",
    href: "/tools/tip-calculator",
  },
  {
    id: "percentage-calculator",
    name: "Percentage & Markup Calculator",
    desc: "Work out percentages, discounts and price markups fast.",
    icon: Percent,
    category: "quick-calculators",
    kind: "instant",
    href: "/tools/percentage-calculator",
  },
  {
    id: "age-calculator",
    name: "Age Calculator",
    desc: "Find the exact age or duration between two dates.",
    icon: Cake,
    category: "quick-calculators",
    kind: "instant",
    href: "/tools/age-calculator",
  },
  {
    id: "timesheet-calculator",
    name: "Timesheet Calculator",
    desc: "Add up hours worked and pay for the week, instantly.",
    icon: Clock3,
    category: "quick-calculators",
    kind: "instant",
    href: "/tools/timesheet-calculator",
  },

  // Everyday Tools
  {
    id: "password-generator",
    name: "Password Generator",
    desc: "Create a strong, random password instantly.",
    icon: KeyRound,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/password-generator",
  },
  {
    id: "typing-speed-test",
    name: "Typing Speed Test",
    desc: "Measure your typing speed in WPM, with live accuracy.",
    icon: Keyboard,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/typing-speed-test",
  },
  {
    id: "countdown-timer-stopwatch",
    name: "Timer & Stopwatch",
    desc: "A countdown timer with alert sound, plus a lap-tracking stopwatch.",
    icon: Timer,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/countdown-timer-stopwatch",
  },
  {
    id: "text-case-converter",
    name: "Text Case Converter",
    desc: "Convert text to UPPERCASE, camelCase, snake_case & more.",
    icon: CaseSensitive,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/text-case-converter",
  },
  {
    id: "color-picker-converter",
    name: "Color Picker & Converter",
    desc: "Pick a color and convert between HEX, RGB, and HSL.",
    icon: Pipette,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/color-picker-converter",
  },
  {
    id: "json-formatter",
    name: "JSON Formatter & Validator",
    desc: "Beautify, minify, and validate JSON instantly.",
    icon: Braces,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/json-formatter",
  },
  {
    id: "text-diff-checker",
    name: "Text Diff Checker",
    desc: "Compare two texts and see exactly what changed.",
    icon: GitCompare,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/text-diff-checker",
  },
  {
    id: "text-to-speech",
    name: "Text to Speech",
    desc: "Convert text to spoken audio, right in your browser.",
    icon: Volume2,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/text-to-speech",
  },
  {
    id: "hash-generator",
    name: "Hash Generator",
    desc: "Generate MD5, SHA-1, SHA-256 & SHA-512 hashes instantly.",
    icon: Hash,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/hash-generator",
  },
  {
    id: "lorem-ipsum-generator",
    name: "Lorem Ipsum Generator",
    desc: "Generate placeholder text by paragraphs, sentences, or words.",
    icon: AlignLeft,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/lorem-ipsum-generator",
  },
  {
    id: "screen-recorder",
    name: "Screen Recorder",
    desc: "Record your screen, a window, or a tab — no install needed.",
    icon: ScreenShare,
    category: "everyday-tools",
    kind: "instant",
    href: "/tools/screen-recorder",
  },
  {
    id: "video-slideshow-maker",
    name: "Video Slideshow Maker",
    desc: "Turn photos into a video with transitions and music.",
    icon: Film,
    category: "media-studio",
    kind: "instant",
    href: "/tools/video-slideshow-maker",
  },
  {
    id: "audio-noise-remover",
    name: "Audio Noise Remover & Enhancer",
    desc: "Reduce background hiss and even out volume.",
    icon: AudioWaveform,
    category: "media-studio",
    kind: "instant",
    href: "/tools/audio-noise-remover",
  },
  {
    id: "audio-transcriber",
    name: "Audio Transcriber & Subtitle Generator",
    desc: "Transcribe speech to text and generate SRT subtitles.",
    icon: Captions,
    category: "media-studio",
    kind: "instant",
    href: "/tools/audio-transcriber",
  },
];

const FAVORITES_KEY = "omnitools:favorites";
const RECENT_KEY = "omnitools:recent";
const MAX_RECENT = 6;

const POPULAR_TOOL_IDS = [
  "pdf-merge",
  "img-compressor",
  "bg-remover",
  "invoice-generator",
  "password-generator",
  "qr-generator",
];

/* -------------------------------------------------------------------------- */
/*  Small shared pieces                                                        */
/* -------------------------------------------------------------------------- */

// AdSlot is now imported from ./components/AdSlot — a single shared
// implementation that renders nothing until ADS_ENABLED is flipped to
// true there, instead of this file's own separate, always-visible
// placeholder. See that file to enable real ads once AdSense is approved.

function CategoryBadge({ accent, children }) {
  const a = ACCENT_MAP[accent];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${a.border} ${a.bg} px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider ${a.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${a.dot}`} />
      {children}
    </span>
  );
}

function ToolCard({ tool, category, isFavorite, onToggleFavorite, onRecordRecent }) {
  const a = ACCENT_MAP[category.accent];
  const Icon = tool.icon;
  return (
    <div
      className={`group relative flex flex-col rounded-2xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-slate-700 hover:bg-slate-900 hover:shadow-lg hover:shadow-black/30`}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(tool.id);
        }}
        aria-label={isFavorite ? "Unpin from favorites" : "Pin to favorites"}
        className={`absolute right-3 top-3 rounded-full p-1.5 transition ${
          isFavorite
            ? "text-amber-400"
            : "text-slate-600 opacity-0 group-hover:opacity-100 hover:text-amber-300"
        }`}
      >
        <Pin className={`h-4 w-4 ${isFavorite ? "fill-amber-400" : ""}`} />
      </button>

      <Link
        href={tool.href}
        onClick={() => onRecordRecent?.(tool.id)}
        className="flex flex-1 flex-col items-start text-left"
      >
        <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${a.bg} ${a.text}`}>
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="pr-6 text-sm font-semibold text-slate-100">{tool.name}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">{tool.desc}</p>
        <span
          className={`mt-3 inline-flex items-center gap-1 text-xs font-medium ${a.text} opacity-0 transition group-hover:opacity-100`}
        >
          Open tool →
        </span>
      </Link>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main page                                                                  */
/* -------------------------------------------------------------------------- */

export default function Page() {
  const [favorites, setFavorites] = useState([]);
  const [recentIds, setRecentIds] = useState([]);
  const [query, setQuery] = useState("");
  const [hydrated, setHydrated] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect -- one-time post-mount read of localStorage (no storage during SSR) */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_KEY);
      if (raw) setFavorites(JSON.parse(raw));
    } catch (e) {
      /* ignore corrupted storage */
    }
    try {
      const rawRecent = window.localStorage.getItem(RECENT_KEY);
      if (rawRecent) setRecentIds(JSON.parse(rawRecent));
    } catch (e) {
      /* ignore corrupted storage */
    }
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds));
  }, [recentIds, hydrated]);

  const toggleFavorite = (id) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  };

  const recordRecent = (id) => {
    setRecentIds((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, MAX_RECENT));
  };


  const filteredTools = useMemo(() => {
    if (!query.trim()) return TOOLS;
    const q = query.toLowerCase();
    return TOOLS.filter((t) => t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q));
  }, [query]);

  const favoriteTools = TOOLS.filter((t) => favorites.includes(t.id));
  const recentTools = recentIds.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);
  const popularTools = POPULAR_TOOL_IDS.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJsonLd() }} />
      <style>{`
        .input {
          background: rgb(2 6 23 / 0.6);
          border: 1px solid rgb(30 41 59);
          border-radius: 0.65rem;
          padding: 0.55rem 0.75rem;
          font-size: 0.8rem;
          color: rgb(241 245 249);
          outline: none;
          width: 100%;
          min-height: 48px;
          box-sizing: border-box;
        }
        .input:focus {
          border-color: rgb(251 191 36 / 0.5);
        }
        @media print {
          body * { visibility: hidden; }
          .invoice-print-area, .invoice-print-area * { visibility: visible; }
          .invoice-print-area {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            margin: 0;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* ---------------------------------------------------------------- */}
      {/* Header */}
      {/* ---------------------------------------------------------------- */}
      <header className="no-print border-b border-slate-900 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
                <LogoMark className="h-5 w-5" />
              </div>
              <div>
                <span className="block text-lg font-black tracking-tight text-slate-50">
                  Quick<span className="text-amber-400">Zeta</span>
                </span>
                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-slate-500">
                  No logins · No uploads · No sign-up
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Privacy-first
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 px-3 py-1.5">
                <Lock className="h-3.5 w-3.5 text-sky-400" />
                Client-side processing
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 px-3 py-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-amber-400" />
                100% free
              </span>
            </div>
          </div>

          <h1 className="text-lg font-bold tracking-tight text-slate-100 sm:text-xl">
            45 free tools that run entirely on your own device
          </h1>

          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools — e.g. invoice, compress, pdf…"
              className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 pl-10 pr-4 text-sm text-slate-100 outline-none transition focus:border-amber-400/50"
            />
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------------------- */}
      {/* Body layout: left rail / content / right rail */}
      {/* ---------------------------------------------------------------- */}
      <div className="no-print mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 md:px-8 lg:grid-cols-[220px_1fr_220px]">
        {/* Left rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-8 space-y-6">
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 space-y-10">
          {/* Popular tools — shown to every visitor, including first-timers with no history */}
          {!query.trim() && (
            <section>
              <div className="mb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Popular tools
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {popularTools.map((tool) => {
                  const category = CATEGORIES.find((c) => c.id === tool.category);
                  return (
                    <ToolCard
                      key={tool.id}
                      tool={tool}
                      category={category}
                      isFavorite={favorites.includes(tool.id)}
                      onToggleFavorite={toggleFavorite}
                      onRecordRecent={recordRecent}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Recently used — localStorage only, no account needed */}
          {recentTools.length > 0 && !query.trim() && (
            <section>
              <div className="mb-3 flex items-center gap-2">
                <History className="h-4 w-4 text-sky-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Recently used
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {recentTools.map((tool) => {
                  const category = CATEGORIES.find((c) => c.id === tool.category);
                  return (
                    <ToolCard
                      key={tool.id}
                      tool={tool}
                      category={category}
                      isFavorite={favorites.includes(tool.id)}
                      onToggleFavorite={toggleFavorite}
                      onRecordRecent={recordRecent}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Favorites */}
          {favoriteTools.length > 0 && !query.trim() && (
            <section>
              <div className="mb-3 flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Your favorites
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {favoriteTools.map((tool) => {
                  const category = CATEGORIES.find((c) => c.id === tool.category);
                  return (
                    <ToolCard
                      key={tool.id}
                      tool={tool}
                      category={category}
                      isFavorite
                      onToggleFavorite={toggleFavorite}
                      onRecordRecent={recordRecent}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {query.trim() ? (
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-300">
                Search results ({filteredTools.length})
              </h2>
              {filteredTools.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-500">
                  No tools match “{query}”. Try a different keyword.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredTools.map((tool) => {
                    const category = CATEGORIES.find((c) => c.id === tool.category);
                    return (
                      <ToolCard
                        key={tool.id}
                        tool={tool}
                        category={category}
                        isFavorite={favorites.includes(tool.id)}
                        onToggleFavorite={toggleFavorite}
                        onRecordRecent={recordRecent}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            CATEGORIES.map((category, idx) => (
              <div key={category.id}>
                <section>
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <div className="mb-1.5">
                        <CategoryBadge accent={category.accent}>{category.name}</CategoryBadge>
                      </div>
                      <p className="text-xs text-slate-500">{category.tagline}</p>
                    </div>
                    <Link
                      href={`/${category.id}`}
                      className="text-xs font-medium text-amber-400 underline underline-offset-2 hover:text-amber-300"
                    >
                      About this category →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {TOOLS.filter((t) => t.category === category.id).map((tool) => (
                      <ToolCard
                        key={tool.id}
                        tool={tool}
                        category={category}
                        isFavorite={favorites.includes(tool.id)}
                        onToggleFavorite={toggleFavorite}
                        onRecordRecent={recordRecent}
                      />
                    ))}
                  </div>
                </section>

                {/* Mid-content ads, spaced between categories */}
                {(idx === 0 || idx === 2) && (
                  <div className="my-8">
                  </div>
                )}
              </div>
            ))
          )}

          {/* ---------------------------------------------------------------- */}
          {/* Explanation — moved below the tools so visitors reach the actual */}
          {/* tool grid immediately; still the page's single H1 for SEO.        */}
          {/* ---------------------------------------------------------------- */}
          <section className="border-t border-slate-900 pt-10">
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-300">
              <p>
                QuickZeta is a collection of free tools for working with PDFs, images, audio, and
                everyday business paperwork — invoices, quotes, receipts, and contract templates among
                them. What makes it different from most "free" tool sites is where the actual work
                happens: every single tool here processes your file directly inside your own browser.
                Nothing is uploaded to a server, not even briefly, because there's no server involved in
                the processing at all.
              </p>
              <p>
                That distinction matters more than it sounds. Sites like the well-known PDF and image
                converters typically upload your file to their servers, process it there, and send back a
                result — often while capping free users at a couple of tasks a day, watermarking the
                output, or nudging you toward a paid plan. Because QuickZeta's tools run locally, there's
                nothing to cap, nothing to watermark, and no file of yours ever sitting on a server
                anywhere, even temporarily.
              </p>
              <p>
                Under the hood, that means real technology doing real work in your browser: a WebAssembly
                build of FFmpeg trims video and converts audio, on-device AI models remove photo
                backgrounds and transcribe speech to text, and PDF pages are re-rendered and rebuilt using
                pdf.js and pdf-lib for compression and merging. It's not a gimmick — these are the same
                categories of processing server-based tools use, just relocated to run on your own machine
                instead of someone else's.
              </p>
            </div>
          </section>

          <section className="border-t border-slate-900 pt-10">
            <h2 className="mb-1 text-lg font-semibold text-slate-100">Frequently asked questions</h2>
            <p className="mb-4 text-sm text-slate-500">
              Common questions about how QuickZeta works, answered directly.
            </p>
            <div className="divide-y divide-slate-900">
              {[
                {
                  q: "Is QuickZeta actually free, with no hidden limits?",
                  a: "Yes. Every tool works with no sign-up, no daily usage cap, and no watermark on your output. The site is supported by ads rather than subscriptions, per-file fees, or a freemium paywall.",
                },
                {
                  q: "Do you upload or store my files anywhere?",
                  a: "No. Every tool processes your file directly inside your own browser. Nothing is uploaded to a server, which means we never see, store, or have access to whatever you're working on.",
                },
                {
                  q: "How is this different from sites like Smallpdf or iLovePDF?",
                  a: "Those sites upload your file to their servers to process it, even if they delete it shortly afterward. QuickZeta never uploads anything at all — the processing happens locally, on your own device, using the same browser capabilities that power the page itself.",
                },
                {
                  q: "Why do some tools take a moment to load the first time?",
                  a: "A few of the more advanced tools — background removal, PDF compression, video and audio conversion — load a specialized processing library the first time you open them, rather than bundling it into every page load. It's a one-time download per browser session; your files still never leave your device.",
                },
                {
                  q: "Will these tools work on my phone?",
                  a: "Yes, the whole site is responsive and works in any modern mobile browser. Heavier tools like video trimming will naturally run slower on an older phone than on a desktop, since your own device is doing all the processing.",
                },
                {
                  q: "Do I need to create an account?",
                  a: "No. There's no login, no email required, and nothing tied to an account — open any tool and start using it immediately.",
                },
              ].map((item) => (
                <details key={item.q} className="group py-3">
                  <summary className="cursor-pointer list-none text-sm font-medium text-slate-200 marker:content-none">
                    <span className="mr-2 inline-block text-amber-400 transition group-open:rotate-45">+</span>
                    {item.q}
                  </summary>
                  <p className="mt-2 pl-5 text-sm text-slate-400">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          <footer className="border-t border-slate-900 pt-6 text-center text-[11px] text-slate-600">
            <nav className="mb-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-slate-500">
              <a href="/about" className="hover:text-slate-300">About</a>
              <Link href="/guides" className="hover:text-slate-300">Guides</Link>
              <a href="/faq" className="hover:text-slate-300">FAQ</a>
              <a href="/privacy" className="hover:text-slate-300">Privacy Policy</a>
              <a href="/terms" className="hover:text-slate-300">Terms</a>
              <a href="/contact" className="hover:text-slate-300">Contact</a>
              <a href="/open-source" className="hover:text-slate-300">Open-source notices</a>
            </nav>
            QuickZeta — no accounts and no file uploads. Your files and text stay on your own
            device.
          </footer>
        </main>

        {/* Right rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-8 space-y-6">
          </div>
        </aside>
      </div>

    </div>
  );
}
