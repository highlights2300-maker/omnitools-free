import Link from "next/link";
import StaticPageShell from "../components/StaticPageShell";
import { HOME_IMAGE, socialMeta } from "../lib/site-meta";
import { GUIDES, GUIDES_UPDATED } from "./guides-data.js";

export const dynamic = "force-static";

export const metadata = {
  title: "Guides — QuickZeta",
  description: "Plain-English guides for everyday file, document and image tasks: merging PDFs, compressing images, invoices, passwords, QR codes and more.",
  alternates: { canonical: "https://quickzeta.com/guides" },
  ...socialMeta({
    title: "QuickZeta Guides — Practical How-To Articles",
    description: "Practical guides to PDFs, images, invoices, passwords, QR codes and business cards, each linked to a free in-browser tool.",
    path: "/guides",
    image: HOME_IMAGE.image,
    imageAlt: HOME_IMAGE.imageAlt,
  }),
  keywords: null,
};

export default function GuidesIndex() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "QuickZeta Guides",
    url: "https://quickzeta.com/guides",
    mainEntity: { "@type": "ItemList", itemListElement: GUIDES.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: `https://quickzeta.com/guides/${g.slug}`, name: g.title })) },
  };
  return (
    <StaticPageShell eyebrow="Learn" title="Guides">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <p>
        Short, practical guides written for people who have a job to finish. Each one explains the idea behind a task, the mistakes
        that cause trouble, and how to do it with the matching free QuickZeta tool, which runs in your browser. Last reviewed {GUIDES_UPDATED}.
      </p>
      <ul className="mt-6 space-y-5">
        {GUIDES.map((g) => (
          <li key={g.slug} className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="text-lg font-semibold text-slate-100">
              <Link href={`/guides/${g.slug}`} className="hover:text-amber-300">{g.title}</Link>
            </h2>
            <p className="mt-1 text-sm text-slate-400">{g.description}</p>
          </li>
        ))}
      </ul>
    </StaticPageShell>
  );
}
