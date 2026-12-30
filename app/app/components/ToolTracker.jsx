"use client";

// Privacy-preserving usage measurement for tool pages. Sends/records ONLY {event name, tool slug} (see lib/privacy-events.mjs):
// never file names, contents, text, numbers or anything typed. Events are inferred from generic interactions:
//   tool_started   first file chosen or first typing/selection in the tool
//   output_downloaded / output_copied   click on a download-style / copy-style control
//   tool_succeeded the first download or copy (a proxy: we cannot see inside tools, and do not try to)
//   tool_failed    an error message (role="alert" paragraph) appeared
//   related_tool_clicked   a link inside the "Related tools" block was used
//   returning_use  the tool page was opened on a day after the first recorded day
import { useEffect } from "react";
import { track, readLocalUsage } from "../lib/analytics";

export default function ToolTracker({ slug }) {
  useEffect(() => {
    if (!slug) return;
    const done = new Set();
    const once = (name) => { if (done.has(name)) return; done.add(name); track(name, { tool: slug }); };

    const usage = readLocalUsage();
    const today = new Date().toISOString().slice(0, 10);
    const seenEarlier = (usage.days || []).some((d) => d < today);
    track("tool_opened", { tool: slug });
    if (seenEarlier) once("returning_use");

    const main = document.querySelector("main");
    const onInput = (e) => { if (e.target?.matches?.("input,select,textarea")) once("tool_started"); };
    const onClick = (e) => {
      const rel = e.target.closest?.("[data-related-tools] a[href^='/tools/']");
      if (rel) {
        const to = rel.getAttribute("href").split("/")[2];
        track("related_tool_clicked", { tool: slug, to });
        return;
      }
      const el = e.target.closest?.("button,a");
      if (!el || !main?.contains(el)) return;
      const label = `${el.getAttribute("aria-label") || ""} ${el.textContent || ""}`;
      if (el.tagName === "A" && el.hasAttribute("download")) { once("tool_started"); track("output_downloaded", { tool: slug }); once("tool_succeeded"); return; }
      if (/\b(download|save as pdf|print)\b/i.test(label)) { once("tool_started"); track("output_downloaded", { tool: slug }); once("tool_succeeded"); }
      else if (/\bcopy\b/i.test(label)) { once("tool_started"); track("output_copied", { tool: slug }); once("tool_succeeded"); }
    };
    const mo = new MutationObserver((records) => {
      for (const r of records) for (const n of r.addedNodes) {
        if (n.nodeType !== 1) continue;
        const alerts = n.matches?.("p[role=alert],div[role=alert]") ? [n] : [...(n.querySelectorAll?.("p[role=alert],div[role=alert]") || [])];
        if (alerts.some((a) => a.textContent.trim())) once("tool_failed");
      }
    });
    document.addEventListener("input", onInput, true);
    document.addEventListener("change", onInput, true);
    document.addEventListener("click", onClick, true);
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => {
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("change", onInput, true);
      document.removeEventListener("click", onClick, true);
      mo.disconnect();
    };
  }, [slug]);
  return null;
}
