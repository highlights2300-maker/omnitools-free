import Link from "next/link";
import { alternatesFor } from "../../lib/i18n/index.mjs";
import ToolPageShell, { FaqBlock } from "../../components/ToolPageShell";
import RelatedTools from "../../components/RelatedTools";
import PdfOrganizerClient from "./PdfOrganizerClient";
import { toolSocialMeta } from "../../lib/site-meta";

export const metadata = {
  title: "Free PDF Organiser: Reorder & Rotate Pages | QuickZeta",
  description:
    "Reorder, rotate, delete and extract PDF pages with page previews, free, with no upload and no sign up. Everything happens in your browser.",
  keywords: [
    "reorder pdf pages free",
    "rotate pdf pages online no upload",
    "delete pages from pdf free",
    "extract pages from pdf",
    "pdf page organizer browser",
  ],
  alternates: alternatesFor("/tools/pdf-organizer"),
  ...toolSocialMeta({
    slug: "pdf-organizer",
    title: "Free PDF Organiser — Reorder, Rotate, Delete & Extract Pages",
    description: "Rearrange the pages of a PDF with previews. Nothing is uploaded.",
  }),
};

const FAQS = [
  { q: "Is the PDF uploaded anywhere?", a: "No. The PDF is read and rebuilt inside your browser tab with open-source libraries (pdf.js for the previews and pdf-lib for the new file). QuickZeta has no server that receives your document." },
  { q: "What can I change?", a: "The order of the pages (with the arrow buttons or by dragging a page card), the rotation of any page, which pages are kept (deleted pages can be brought back until you leave), and you can extract only the pages you tick into a new file." },
  { q: "Is the original file changed?", a: "No. Your original stays exactly as it was. The tool creates a new PDF that you download." },
  { q: "Are the previews the real pages?", a: "Yes, they are drawn from the actual PDF. A page that cannot be drawn shows “No preview”, but it is still copied into the new file." },
  { q: "Is there a size limit?", a: "PDFs up to 100 MB and 2,000 pages are accepted so your browser tab does not run out of memory. Larger files are refused with an explanation; split them first with the PDF Splitter." },
  { q: "What is not preserved?", a: "Pages are copied into a new document. Bookmarks, fillable form fields and document-level settings of the original are not carried over; the visible page content is." },
  { q: "Password-protected PDFs?", a: "They are refused with a clear message. Remove the password with the program that created the file first." },
];

export default function PdfOrganizerPage() {
  return (
    <ToolPageShell
      slug="pdf-organizer"
      description={metadata.description}
      title="Free PDF Organiser"
      subtitle="Rearrange, rotate, delete and extract the pages of a PDF, with previews, entirely in your browser."
      article={
        <>
          <section>
            <h2 className="text-lg font-semibold text-slate-100">Fix a PDF without a desktop program</h2>
            <p className="mt-2">
              Scans arrive upside down, appendices land in the wrong place, and one page that should never have been included is always in the
              middle. This tool shows every page as a card, so you can see what you are changing: move a page earlier or later, turn it, remove
              it, or tick a few pages and extract only those into their own file. The new PDF is built on your device and handed straight to you.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-100">Using it</h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5">
              <li>Choose a PDF. Page cards appear with previews.</li>
              <li>Use the buttons on a card to move, rotate, preview or delete it, or tick cards and use the toolbar to act on several at once. You can also type a range such as 1-3, 7 and press Select range.</li>
              <li>Press Export to download all remaining pages in their new order, or Extract to download only the ticked pages.</li>
            </ol>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-100">Organise, split or merge?</h2>
            <p className="mt-2">
              Use the organiser when you are working on one document. To cut one document into many files use the{" "}
              <Link href="/tools/pdf-splitter" className="text-amber-400 underline underline-offset-2">PDF Splitter</Link>; to join several documents use the{" "}
              <Link href="/tools/pdf-merger" className="text-amber-400 underline underline-offset-2">PDF Merger</Link>. After organising, the{" "}
              <Link href="/tools/pdf-compressor" className="text-amber-400 underline underline-offset-2">PDF Compressor</Link> can reduce the size for email.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-100">Advantages and limitations</h2>
            <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Advantages</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-300">
                  <li>Pages are copied, not re-rendered, so quality is unchanged</li>
                  <li>No watermark, no account, no upload</li>
                  <li>Deleted pages can be restored until you leave the page</li>
                </ul>
              </div>
              <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">Limitations</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-300">
                  <li>Bookmarks and fillable form fields are not carried over</li>
                  <li>Up to 100 MB and 2,000 pages</li>
                  <li>Password-protected files must be unlocked first</li>
                  <li>Changes are not saved if you close the tab</li>
                </ul>
              </div>
            </div>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-100">Nothing leaves your device</h2>
            <p className="mt-2">
              The previews and the new file are produced locally. See the{" "}
              <Link href="/privacy" className="text-amber-400 underline underline-offset-2">Privacy Policy</Link> for the full details.
            </p>
          </section>
          <FaqBlock items={FAQS} />
          <RelatedTools currentTool="pdf-organizer" />
        </>
      }
    >
      <PdfOrganizerClient />
    </ToolPageShell>
  );
}
