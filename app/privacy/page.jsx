import StaticPageShell from "../components/StaticPageShell";
import { HOME_IMAGE, socialMeta } from "../lib/site-meta";

export const metadata = {
  title: "Privacy Policy — QuickZeta",
  description:
    "How QuickZeta handles your data: what we don't collect, what our advertising and analytics partners do, and your choices.",
  alternates: { canonical: "https://quickzeta.com/privacy" },
  ...socialMeta({
    title: 'Privacy Policy — QuickZeta',
    description: "How QuickZeta handles your data: what we don't collect, what our advertising and analytics partners do, and your choices.",
    path: "/privacy",
    image: HOME_IMAGE.image,
    imageAlt: HOME_IMAGE.imageAlt,
  }),
};

function H2({ children }) {
  return <h2 className="mt-2 text-lg font-semibold text-slate-100">{children}</h2>;
}

// Fixed date, updated by hand when this policy changes (a build-time date would
// change on every deploy and say nothing about when the policy last changed).
const LAST_UPDATED = "29 December 2026";

export default function PrivacyPage() {
  return (
    <StaticPageShell eyebrow="Legal" title="Privacy Policy">
      <p className="text-slate-400">Last updated: {LAST_UPDATED}</p>

      <p>
        QuickZeta is built around a simple idea: your files should never leave your device. Every
        tool on this site — the PDF merger, image compressor, invoice generator, and everything else —
        processes your data locally, inside your own browser. We do not operate a server that receives,
        stores, or scans the files, text, or images you work with here.
      </p>

      <H2>What we don't collect</H2>
      <ul className="list-disc space-y-1 pl-5 text-slate-400">
        <li>We don't require an account, so we have no name, email, or password of yours on file.</li>
        <li>We don't upload, store, or view any file you process with a tool on this site.</li>
        <li>We don't run analytics that identify you individually or track you across other websites.</li>
      </ul>

      <H2>Local storage in your browser</H2>
      <p>
        A few features — like pinning favorite tools — save small pieces of information (such as which
        tools you've favorited) directly in your browser's local storage. This data stays on your device
        and is never transmitted to us.
      </p>

      <H2>Aggregate, privacy-friendly site analytics</H2>
      <p>
        To understand roughly how many people visit the site and which tools are most used, we use
        Vercel Web Analytics — a privacy-focused analytics service built into our hosting provider. It
        doesn't use cookies, and it doesn't identify you individually: visitors are represented by a
        one-way hash generated from the request, which is discarded within 24 hours and can't be used to
        track you across other websites. We only ever see aggregate numbers — total visits, popular
        pages — never anything tied back to a specific person.
      </p>

      <H2>Advertising</H2>
      <p>
        QuickZeta does not currently show advertisements and does not load any advertising script.
        We intend to apply for Google AdSense to help cover running costs. If advertising is ever
        switched on, it will be limited to selected article pages (the guides), never inside the tools
        where you work with your files. Nothing advertising-related is loaded until you choose
        "Allow ads" in a clear banner where "Decline" is just as easy, you can change your mind at any
        time, and a kill switch lets us turn all ads off at once. We will update this page before that happens. Google would then be able to use cookies and device
        identifiers to show and measure ads; see{" "}
        <a
          href="https://policies.google.com/technologies/partner-sites"
          className="text-amber-400 underline underline-offset-2"
          target="_blank"
          rel="noopener noreferrer"
        >
          Google's Partner Sites policy
        </a>{" "}
        and{" "}
        <a
          href="https://adssettings.google.com"
          className="text-amber-400 underline underline-offset-2"
          target="_blank"
          rel="noopener noreferrer"
        >
          Google Ad Settings
        </a>
        .
      </p>

      <H2>Usage measurement</H2>
      <p>
        We want to know which tools are useful, without learning anything about you. Where analytics are
        switched on they record page views and a small fixed set of events (a tool was opened, started,
        finished with a download or copy, showed an error, or a related tool was clicked). An event
        contains only the event name and the tool name. It never contains file names, file contents,
        text you type, passwords, e-mail addresses or numbers. The analytics we use do not set cookies.
        "Finished" is inferred from a download or copy click, so it is an approximation.
      </p>

      <H2>Your data on this device</H2>
      <p>
        QuickZeta has no accounts. Your browser keeps a few small items so the home page can show your
        pinned and recent tools and remember an advertising choice. You can look at, download, import or
        delete all of it on the{" "}
        <a href="/your-data" className="text-amber-400 underline underline-offset-2">Your data page</a>.
      </p>

      <H2>Cookies</H2>
      <p>
        QuickZeta does not set cookies of its own, and our site analytics do not use cookies. While
        advertising is switched off, no advertising cookies are set by this site. You can block or
        delete cookies in your browser settings at any time; none of the tools depend on cookies.
      </p>

      <H2>Libraries and models downloaded when you use a tool</H2>
      <p>
        Most processing code is served from QuickZeta itself (the PDF, GIF and video/audio engines).
        Two tools still download code and an AI model from public hosts the first time you use them:
        the background remover (the imgly library from cdn.jsdelivr.net and its model files from that
        library's model host) and the audio transcriber (transformers.js from cdn.jsdelivr.net and a
        speech model from Hugging Face). Your browser makes these requests, so those hosts can see your
        IP address, as with any website. They fetch code and models only; your files, text and
        recordings are not sent with them.
      </p>

      <H2>Text to speech</H2>
      <p>
        The text-to-speech tool uses the speech voices built into your browser and, by default, only
        offers voices your browser reports as on-device. Some browsers, notably Chrome and Edge, also
        have voices processed by an online service run by the browser vendor. Those are hidden until
        you tick "Allow online voices", and the tool never switches to one by itself: if no on-device
        voice is available it tells you instead. Whether a voice is on-device is what the browser reports.
      </p>

      <H2>Children's privacy</H2>
      <p>
        QuickZeta is not directed at children under 13, and we do not knowingly collect personal
        information from anyone in that age group.
      </p>

      <H2>Changes to this policy</H2>
      <p>
        If this policy changes, we'll update the date at the top of this page. Continued use of the site
        after a change means you accept the updated policy.
      </p>

      <H2>Contact</H2>
      <p>
        Questions about this policy? Reach out via the{" "}
        <a href="/contact" className="text-amber-400 underline underline-offset-2">
          contact page
        </a>
        .
      </p>
    </StaticPageShell>
  );
}
