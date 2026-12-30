"use client";

// Advertising choice. Shown ONLY on pages where an ad could appear (public guide pages) and only while ads are enabled,
// so in the shipped state it never renders. "Decline" is as easy as "Allow". Choice stays on this device only.
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { adsConfig } from "../lib/ads-config";
import { consentNeeded } from "../lib/ads-policy.mjs";
import { subscribe, getConsentSnapshot, getConsentServerSnapshot, setConsent, withdrawConsent } from "../lib/ads-runtime";

export default function ConsentBanner() {
  const pathname = usePathname() || "/";
  const consent = useSyncExternalStore(subscribe, getConsentSnapshot, getConsentServerSnapshot);
  if (!consentNeeded({ config: adsConfig, pathname })) return null;

  if (consent === "unknown") {
    return (
      <section role="dialog" aria-label="Advertising choices" className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-700 bg-slate-900/95 p-4 shadow-2xl backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-300">
            This article page can show ads from Google AdSense, which may use cookies and similar technologies to show and measure ads.
            Our tools never show ads and never see your files. Do you want to allow ads on article pages?
            See our <a className="underline" href="/privacy">privacy policy</a>.
          </p>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => setConsent("denied")} className="h-11 rounded-lg border border-slate-600 px-5 text-sm font-semibold text-slate-100 hover:bg-slate-800">Decline</button>
            <button onClick={() => setConsent("granted")} className="h-11 rounded-lg border border-slate-600 px-5 text-sm font-semibold text-slate-100 hover:bg-slate-800">Allow ads</button>
          </div>
        </div>
      </section>
    );
  }
  return (
    <div className="fixed bottom-2 left-2 z-40">
      <button onClick={withdrawConsent} className="rounded-md border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800">
        Change advertising choice (currently: {consent === "granted" ? "ads allowed" : "ads declined"})
      </button>
    </div>
  );
}
