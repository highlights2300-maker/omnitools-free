"use client";
// Browser-side runtime for consent state, the remote kill file and the ad script loader.
// All "may an ad load?" decisions go through canShowAds() in ads-policy.mjs.
import { adsConfig, ADS_KILL_URL, AD_SCRIPT_HOST } from "./ads-config";
import { readConsent, writeConsent, clearConsent, CONSENT_KEY } from "./consent.mjs";
import { adEligiblePath } from "./ads-policy.mjs";

const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
// Another tab changed the consent record: update this tab at once. If an ad script is already running here and consent is
// no longer "granted", the only way to stop it is a reload (the page then loads without any ad code).
const onStorage = (e) => {
  if (e.key !== null && e.key !== CONSENT_KEY) return;
  if (scriptLoaded && readConsent(window.localStorage) !== "granted") { window.location.reload(); return; }
  emit();
};
export const subscribe = (l) => {
  listeners.add(l);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
};
export const isAdScriptLoaded = () => scriptLoaded;

export const getConsentSnapshot = () => readConsent(window.localStorage);
export const getConsentServerSnapshot = () => "unknown";
export function setConsent(value) {
  writeConsent(window.localStorage, value);
  emit();
}
export function withdrawConsent() {
  clearConsent(window.localStorage);
  emit();
  // An already-loaded ad script cannot be unloaded, so reload to guarantee no further ad requests are made.
  if (scriptLoaded) window.location.reload();
}

let killState = "unchecked"; // unchecked | ok | disabled | unreachable
let killPromise = null;
export const getKillSnapshot = () => killState;
export const getKillServerSnapshot = () => "unchecked";
export function checkKillFile() {
  if (!adsConfig.enabled || killPromise) return killPromise;
  killPromise = fetchKill();
  return killPromise;
}
function fetchKill() {
  return fetch(ADS_KILL_URL, { cache: "no-store", credentials: "omit" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("http"))))
    .then((j) => (killState = j && j.disabled === false ? "ok" : "disabled"))
    .catch(() => (killState = "unreachable"))
    .finally(() => {
      // Switched off while this page was open and an ad script already runs: reload so it is gone. A merely unreachable
      // file hides the slots (fails closed) but does not reload, because reloading without a network would break the page.
      if (killState === "disabled" && scriptLoaded) { window.location.reload(); return; }
      emit();
    });
}
/** Re-reads the kill file during an active session (timer, tab becoming visible, network coming back). */
export function recheckKill() {
  if (!adsConfig.enabled || adsConfig.emergencyDisable) return null;
  killPromise = fetchKill();
  return killPromise;
}
export const KILL_RECHECK_MS = 60 * 1000;

/** Called for every client-side navigation: an ad script must never keep running on a page that may not show ads. */
export function leaveIfNotEligible(pathname) {
  if (scriptLoaded && !adEligiblePath(pathname, adsConfig.allowedPaths)) { window.location.reload(); return true; }
  return false;
}
/** Click guard: internal links that lead out of an ad-eligible page are made full-page loads, which discards the ad script. */
export function shouldForceFullLoad(href) {
  if (!scriptLoaded) return false;
  try {
    const u = new URL(href, window.location.href);
    if (u.origin !== window.location.origin) return false;
    return !adEligiblePath(u.pathname, adsConfig.allowedPaths);
  } catch { return false; }
}

let scriptLoaded = false;
export function loadAdScript() {
  if (scriptLoaded || document.querySelector("script[data-qz-ads]")) return;
  scriptLoaded = true;
  window.__qzAdScriptLoaded = true;
  const s = document.createElement("script");
  s.async = true;
  s.crossOrigin = "anonymous";
  s.dataset.qzAds = "1";
  s.src = `${AD_SCRIPT_HOST}/pagead/js/adsbygoogle.js?client=ca-${adsConfig.publisherId}`;
  document.head.appendChild(s);
}
