// Central advertising configuration. Advertising is OFF by default and nothing here loads any script.
//
// Turning ads on later is a deliberate, multi-step owner action (see docs/ADSENSE-APPLICATION-CHECKLIST.md):
//   1. Google approves the site and a Google-certified consent platform (CMP) is configured for EEA/UK/Swiss visitors,
//   2. set ADS_ENABLED to true (or build with NEXT_PUBLIC_QZ_ADS=1 for the controlled test build),
//   3. list the content pages that may show ads in ADS_ALLOWED_PATHS (guides only),
//   4. add real ad unit ids to AD_UNITS.
// Even then the checks in ads-policy.mjs ALWAYS apply and cannot be bypassed from this file:
//   emergency switch, remote kill file, private-tool deny-list, allow-list, consent.

// NEXT_PUBLIC_QZ_ADS=1 exists ONLY so the automated tests can build an ads-enabled copy against stub endpoints.
const TEST_BUILD = process.env.NEXT_PUBLIC_QZ_ADS === "1";

export const ADS_ENABLED = TEST_BUILD ? true : false;
export const ADS_EMERGENCY_DISABLE = false; // set true and redeploy to switch all ads off at once

// Publisher id as published in public/ads.txt (existing, not invented). The test build uses an obviously fake id so it can
// never be mistaken for, or send traffic to, the real account.
export const ADSENSE_PUBLISHER_ID = TEST_BUILD ? "pub-0000000000000000" : "pub-4888254554218740";

// Real activation requires a Google-certified consent platform (CMP) for EEA/UK/Switzerland visitors. The owner sets this to
// true ONLY after configuring one (see docs/ADSENSE-APPLICATION-CHECKLIST.md). Until then live ads stay blocked even if ADS_ENABLED is flipped.
export const CMP_CERTIFIED = false;

// Exact paths or prefixes ending in "/". Empty = ads nowhere. Tool pages are denied regardless (see ads-policy.mjs).
export const ADS_ALLOWED_PATHS = TEST_BUILD ? ["/guides/"] : [];

// Real ad unit ids go here once AdSense issues them. Left empty on purpose.
export const AD_UNITS = TEST_BUILD ? { banner: "0000000000", square: "0000000000" } : {};

// Remote kill file: if /ads-kill.json says {"disabled": true} - or cannot be fetched - no ad script is loaded.
export const ADS_KILL_URL = "/ads-kill.json";

// The test build can only ever talk to a host that cannot resolve (".invalid" is reserved by RFC 2606): no real impressions, ever.
export const AD_SCRIPT_HOST = TEST_BUILD ? "https://ad-stub.invalid" : "https://pagead2.googlesyndication.com";

export const adsConfig = {
  mode: TEST_BUILD ? "test" : "live",
  cmpCertified: CMP_CERTIFIED,
  enabled: ADS_ENABLED,
  emergencyDisable: ADS_EMERGENCY_DISABLE,
  publisherId: ADSENSE_PUBLISHER_ID,
  allowedPaths: ADS_ALLOWED_PATHS,
  units: AD_UNITS,
};
