"use client";

import { useState } from "react";
import { ShieldCheck, ChevronUp, ChevronDown } from "lucide-react";

// An honest explanation instead of a live counter. The previous widget showed
// "0 files sent to a server" by watching fetch/XHR bodies only. That could not
// see sendBeacon, WebSocket, form posts or requests made from workers, so the
// number could read "0" even if something had gone out. What we can stand
// behind is: the tools are written to process files locally, and the project's
// automated browser test (tests/privacy.e2e.mjs) checks that a unique marker
// typed into a tool is never present in any outgoing request.
export default function NetworkTrustWidget() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-[calc(100vw-2rem)] select-none">
      <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950/90 shadow-lg backdrop-blur">
        <button
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls="qz-privacy-note"
          className="flex w-full items-center gap-2 px-3 py-2 text-left"
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="text-[11px] text-slate-300">How your files are handled</span>
          {expanded ? (
            <ChevronDown className="ml-1 h-3 w-3 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronUp className="ml-1 h-3 w-3 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {expanded && (
          <div
            id="qz-privacy-note"
            className="w-72 max-w-full border-t border-slate-800 px-3 py-2.5 text-[11px] leading-relaxed text-slate-400"
          >
            <p>
              QuickZeta has no upload feature and no server that receives your files. The tools
              process them in your browser.
            </p>
            <p className="mt-1.5">
              Some tools download a library or AI model the first time you use them, which your
              browser fetches from a public host. Those downloads do not include your files.
            </p>
            <p className="mt-1.5">
              <a href="/privacy" className="text-amber-400 underline underline-offset-2">
                Read the full privacy policy
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
