"use client";

// Renders nothing unless EVERY rule in lib/ads-policy.mjs passes (ads enabled, no emergency switch, remote kill file
// says ok, public article page on the allow-list, never a tool page, a real ad unit, and the visitor said yes).
// While ads are off (the shipped state) this component renders null and loads nothing.
import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { adsConfig } from "../lib/ads-config";
import { canShowAds } from "../lib/ads-policy.mjs";
import {
  subscribe, getConsentSnapshot, getConsentServerSnapshot, getKillSnapshot, getKillServerSnapshot, checkKillFile, recheckKill, KILL_RECHECK_MS, loadAdScript,
} from "../lib/ads-runtime";

const SIZE_MAP = {
  banner: { width: 728, height: 90 },
  sidebar: { width: 300, height: 600 },
  rail: { width: 300, height: 600 },
  square: { width: 300, height: 250 },
};

export default function AdSlot({ variant = "banner" }) {
  const pathname = usePathname() || "/";
  const consent = useSyncExternalStore(subscribe, getConsentSnapshot, getConsentServerSnapshot);
  const remoteKill = useSyncExternalStore(subscribe, getKillSnapshot, getKillServerSnapshot);
  const decision = canShowAds({ config: adsConfig, pathname, consent, remoteKill, variant });
  const pushed = useRef(false);

  useEffect(() => {
    if (adsConfig.enabled && !adsConfig.emergencyDisable) checkKillFile();
  }, []);

  // While an ad can show, keep re-reading the kill file so switching ads off takes effect in sessions that are already open.
  const watching = adsConfig.enabled && !adsConfig.emergencyDisable && consent === "granted";
  useEffect(() => {
    if (!watching) return;
    const again = () => { if (document.visibilityState !== "hidden") recheckKill(); };
    const t = setInterval(again, KILL_RECHECK_MS);
    document.addEventListener("visibilitychange", again);
    window.addEventListener("online", again);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", again); window.removeEventListener("online", again); };
  }, [watching]);

  useEffect(() => { if (!decision.allowed) pushed.current = false; }, [decision.allowed]); // a slot that comes back needs a fresh push

  useEffect(() => {
    if (!decision.allowed || pushed.current) return;
    pushed.current = true;
    loadAdScript();
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* ad blockers or script failure must never break the page */
    }
  }, [decision.allowed]);

  if (!decision.allowed) return null;
  const { width, height } = SIZE_MAP[variant] || SIZE_MAP.banner;
  return (
    <aside aria-label="Advertisement" className="mx-auto flex flex-col items-center justify-center" style={{ minHeight: height }}>
      <p className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">Advertisement</p>
      <ins
        className="adsbygoogle"
        style={{ display: "inline-block", width, height }}
        data-ad-client={`ca-${adsConfig.publisherId}`}
        data-ad-slot={adsConfig.units[variant]}
      />
    </aside>
  );
}
