"use client";
import { useEffect } from "react";
// The root layout is shared by both languages and renders <html lang="en">. French pages wrap their content in a lang="fr" element
// (so assistive technology reads it correctly even before JavaScript runs) and this keeps <html lang> in step once the page is live.
export default function LangEffect({ lang }) {
  useEffect(() => {
    const prev = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => { document.documentElement.lang = prev; };
  }, [lang]);
  return null;
}
