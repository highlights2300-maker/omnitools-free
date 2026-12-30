// The ONLY place that decides whether an ad may load. Pure function so every rule is unit-tested.
// Order matters: the kill switches come first and nothing later can override them.

// Pages that handle private files, text or business details never show ads, even if someone adds them to the allow-list.
export const PRIVATE_PATH_PREFIXES = ["/tools/", "/welcome", "/business-kits", "/quick-calculators", "/privacy", "/terms"];

export function isPrivatePath(pathname) {
  return PRIVATE_PATH_PREFIXES.some((p) => (p.endsWith("/") ? pathname.startsWith(p) : pathname === p || pathname.startsWith(p + "/")));
}

export function pathAllowed(pathname, allowed) {
  return allowed.some((p) => (p.endsWith("/") ? pathname.startsWith(p) && pathname.length > p.length : pathname === p));
}

/**
 * @param {{config:{enabled:boolean,emergencyDisable:boolean,publisherId:string,allowedPaths:string[],units:Record<string,string>},
 *          pathname:string, consent:"granted"|"denied"|"unknown", remoteKill:"ok"|"disabled"|"unreachable"|"unchecked", variant?:string}} input
 * @returns {{allowed:boolean, reason:string}}
 */
export function canShowAds({ config, pathname, consent, remoteKill, variant = "banner" }) {
  if (config.emergencyDisable) return { allowed: false, reason: "emergency-disable" };
  if (!config.enabled) return { allowed: false, reason: "ads-disabled" };
  // Live ads need a certified consent platform; only the stub-endpoint test build may run without one.
  if (config.mode !== "test" && !config.cmpCertified) return { allowed: false, reason: "cmp-not-certified" };
  if (remoteKill !== "ok") return { allowed: false, reason: `remote-kill-${remoteKill}` }; // fails closed
  if (isPrivatePath(pathname)) return { allowed: false, reason: "private-page" };
  if (!pathAllowed(pathname, config.allowedPaths)) return { allowed: false, reason: "path-not-allowlisted" };
  if (!config.publisherId || !/^pub-\d{10,}$/.test(config.publisherId)) return { allowed: false, reason: "no-publisher-id" };
  if (!config.units[variant]) return { allowed: false, reason: "no-ad-unit" };
  if (consent !== "granted") return { allowed: false, reason: `consent-${consent}` };
  return { allowed: true, reason: "ok" };
}

// Whether we should even ASK for consent on this page (no banner when ads cannot show here anyway).
/** True when an ad script, once loaded, may keep running on this page. Everything else needs a full page load. */
export function adEligiblePath(pathname, allowedPaths) {
  return !isPrivatePath(pathname) && pathAllowed(pathname, allowedPaths);
}

export function consentNeeded({ config, pathname }) {
  if (config.emergencyDisable || !config.enabled) return false;
  if (isPrivatePath(pathname)) return false;
  return pathAllowed(pathname, config.allowedPaths);
}
