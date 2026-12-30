import StaticPageShell from "../components/StaticPageShell";
import { Mail } from "lucide-react";
import { CONTACT_EMAIL, FALLBACK_CONTACT_EMAIL } from "../lib/site-config";
import { HOME_IMAGE, socialMeta } from "../lib/site-meta";

export const metadata = {
  title: "Contact — QuickZeta",
  description: "Get in touch with the team behind QuickZeta.",
  ...socialMeta({
    title: 'Contact QuickZeta — Report a Bug or Suggest a Tool',
    description: 'Email QuickZeta to report a bug, ask a question or suggest a new free browser tool.',
    path: "/contact",
    image: HOME_IMAGE.image,
    imageAlt: HOME_IMAGE.imageAlt,
  }),
  keywords: null,
};

export default function ContactPage() {
  return (
    <StaticPageShell eyebrow="Get in touch" title="Contact">
      <p>
        Found a bug, have a tool idea, or a question about how something works? We'd like to hear it.
      </p>

      <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-400/10 text-amber-400">
          <Mail className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-100">Email us</p>
          {/* OWNER INPUT: set CONTACT_EMAIL in app/lib/site-config.js to an address on your own domain. */}
          <a
            href={`mailto:${CONTACT_EMAIL || FALLBACK_CONTACT_EMAIL}`}
            className="text-sm text-amber-400 underline underline-offset-2"
          >
            {CONTACT_EMAIL || FALLBACK_CONTACT_EMAIL}
          </a>
        </div>
      </div>

      <p className="text-slate-400">
        We read every message, though as a small, independent operation, replies may take a few
        days.
      </p>
    </StaticPageShell>
  );
}
