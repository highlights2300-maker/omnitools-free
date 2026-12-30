"use client";

import { useMemo, useState } from "react";
import { useToolText } from "../../lib/i18n/useToolText";

function StatBox({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3 text-center">
      <div className="font-mono text-xl font-semibold text-amber-400">{value}</div>
      <div className="mt-1 text-[11px] uppercase tracking-wider text-slate-500">{label}</div>
    </div>
  );
}

// Small English stop-word list so the "top words" view shows meaningful words.
const STOP = new Set(
  "a an and are as at be but by for from had has have he her his i if in is it its me my of on or our she so that the their them they this to was we were what when which who will with you your".split(
    " "
  )
);

// Common French words left out of the "most repeated words" list on the French page.
const STOP_FR = new Set("le la les un une des du de d l et ou à au aux en dans sur sous par pour avec sans ce cet cette ces je tu il elle on nous vous ils elles me te se mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs qui que quoi dont où ne pas plus mais donc or ni car est sont était être a ont avait avoir y".split(" "));

const LIMITS = [
  { key: "limitX", max: 280 },
  { key: "limitSms", max: 160 },
  { key: "limitMeta", max: 160 },
  { key: "limitTitle", max: 60 },
];

function fmtMinutes(words, wpm, t) {
  if (words === 0) return `0 ${t("min")}`;
  const mins = words / wpm;
  if (mins < 1) return `${Math.max(1, Math.round(mins * 60))} ${t("sec")}`;
  return `${Math.round(mins)} ${t("min")}`;
}

export default function WordCounterClient() {
  const { t, locale } = useToolText("word-counter");
  const [text, setText] = useState("");

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const wordList = trimmed ? trimmed.split(/\s+/) : [];
    const chars = [...text].length; // counts emoji and accented letters as one character each
    const charsNoSpaces = [...text.replace(/\s/g, "")].length;
    const sentences = trimmed ? (trimmed.match(/[.!?]+(?=\s|$)/g) || []).length || 1 : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length).length : 0;

    const freq = new Map();
    for (const raw of wordList) {
      const w = raw.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      if (w.length < 2 || STOP.has(w) || (locale === "fr" && STOP_FR.has(w))) continue;
      freq.set(w, (freq.get(w) || 0) + 1);
    }
    const top = [...freq.entries()]
      .filter(([, n]) => n > 1)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6);

    return { words: wordList.length, chars, charsNoSpaces, sentences, paragraphs, top };
  }, [text, locale]);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <textarea
        aria-label={t("textLabel")}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("placeholder")}
        className="h-64 w-full resize-none rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-100 outline-none transition focus:border-amber-400/50"
      />
      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={() => setText("")}
          disabled={!text}
          className="h-9 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t("clear")}
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-live="polite">
        <StatBox label={t("words")} value={stats.words.toLocaleString()} />
        <StatBox label={t("characters")} value={stats.chars.toLocaleString()} />
        <StatBox label={t("noSpaces")} value={stats.charsNoSpaces.toLocaleString()} />
        <StatBox label={t("sentences")} value={stats.sentences.toLocaleString()} />
        <StatBox label={t("paragraphs")} value={stats.paragraphs.toLocaleString()} />
        <StatBox label={t("readingTime")} value={fmtMinutes(stats.words, 200, t)} />
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        {t("timesNote", { speak: fmtMinutes(stats.words, 130, t) })}
      </p>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
          <h2 className="mb-2 text-xs font-medium text-slate-300">{t("limitsTitle")}</h2>
          <ul className="space-y-1.5 text-xs">
            {LIMITS.map((l) => {
              const left = l.max - stats.chars;
              return (
                <li key={l.key} className="flex items-center justify-between gap-3">
                  <span className="text-slate-400">
                    {t(l.key)}: {l.max}
                  </span>
                  <span className={`font-mono ${left < 0 ? "text-red-400" : "text-emerald-400"}`}>
                    {left < 0 ? t("over", { n: Math.abs(left) }) : t("left", { n: left })}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[11px] text-slate-500">{t("limitsNote")}</p>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
          <h2 className="mb-2 text-xs font-medium text-slate-300">{t("topTitle")}</h2>
          {stats.top.length === 0 ? (
            <p className="text-xs text-slate-500">{t("topEmpty")}</p>
          ) : (
            <ul className="flex flex-wrap gap-2 text-xs">
              {stats.top.map(([w, n]) => (
                <li key={w} className="rounded-full border border-slate-700 px-2.5 py-1 text-slate-300">
                  {w} <span className="font-mono text-amber-400">×{n}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[11px] text-slate-500">{t("topNote")}</p>
        </section>
      </div>
    </div>
  );
}
