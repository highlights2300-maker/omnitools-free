"use client";

// Keeps advertising code away from private pages. Next.js client-side navigation never unloads scripts, so an ad script
// loaded on a guide would otherwise keep running after the visitor opens a tool. While an ad script is running:
//  - clicks on internal links that lead to a page where ads are not allowed become full page loads (discarding the script);
//  - any other client navigation (back/forward, router.push) to such a page reloads the page immediately.
// Does nothing at all while no ad script has been loaded (always the case in the shipped state).
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { shouldForceFullLoad, leaveIfNotEligible } from "../lib/ads-runtime";

export default function AdBoundaryGuard() {
  const pathname = usePathname() || "/";
  useEffect(() => { leaveIfNotEligible(pathname); }, [pathname]);
  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      if (shouldForceFullLoad(a.href)) {
        e.preventDefault();
        e.stopPropagation();
        window.location.assign(a.href);
      }
    };
    document.addEventListener("click", onClick, true); // capture: runs before Next's own link handler
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
