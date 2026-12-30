// Advertising consent record. Stored only in this browser (localStorage). Default is "unknown" = no ads, no tracking.
export const CONSENT_KEY = "qz:consent:v1";
export const CONSENT_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000; // ask again after ~6 months

export function readConsent(storage, now = Date.now()) {
  try {
    const raw = storage?.getItem(CONSENT_KEY);
    if (!raw) return "unknown";
    const rec = JSON.parse(raw);
    if (!rec || (rec.value !== "granted" && rec.value !== "denied") || typeof rec.at !== "number") return "unknown";
    if (now - rec.at > CONSENT_MAX_AGE_MS || rec.at > now + 60_000) return "unknown";
    return rec.value;
  } catch {
    return "unknown";
  }
}

export function writeConsent(storage, value, now = Date.now()) {
  if (value !== "granted" && value !== "denied") throw new Error("invalid consent value");
  storage.setItem(CONSENT_KEY, JSON.stringify({ value, at: now, v: 1 }));
}

export function clearConsent(storage) {
  try { storage.removeItem(CONSENT_KEY); } catch { /* ignore */ }
}
