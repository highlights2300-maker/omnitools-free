"use client";

import { useEffect } from "react";

// Many tool forms place a visible <label> directly before its control without a for/id pair, so screen
// readers announce an unnamed field. This links each such label to the control that follows it (the
// next sibling, or the first control inside it). It never overrides an existing for/id, wrapping label,
// aria-label or aria-labelledby, and it only changes attributes (no layout).
const CONTROL = "input:not([type=hidden]), select, textarea";
let counter = 0;

function link(root) {
  root.querySelectorAll("label:not([for])").forEach((label) => {
    if (label.querySelector(CONTROL)) return; // wrapping label already works
    const next = label.nextElementSibling;
    if (!next) return;
    const control = next.matches?.(CONTROL) ? next : next.querySelector?.(CONTROL);
    if (!control || control.labels?.length || control.hasAttribute("aria-label") || control.hasAttribute("aria-labelledby")) return;
    if (!control.id) control.id = "qz-field-" + ++counter;
    label.setAttribute("for", control.id);
  });
}

export default function LabelLinker() {
  useEffect(() => {
    link(document);
    const mo = new MutationObserver((records) => {
      for (const r of records) for (const n of r.addedNodes) if (n.nodeType === 1) link(n.parentElement || document);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  return null;
}
