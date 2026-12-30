"use client";

import { useMemo, useRef, useState } from "react";
import { csvToJson, jsonToCsv, MAX_INPUT_BYTES } from "../../lib/csv-json.mjs";
import { UploadCloud, FileOutput } from "lucide-react";

const textareaClass =
  "h-64 w-full rounded-lg border border-slate-800 bg-slate-950/60 p-3 font-mono text-xs text-slate-100 outline-none transition focus:border-amber-400/50";

const DISPLAY_MAX_CHARS = 1_000_000;
export default function CsvJsonConverterClient() {
  const [mode, setMode] = useState("csv-to-json");
  const [input, setInput] = useState(
    "name,role,department\nAva Chen,Designer,Product\nLiam Ortiz,Engineer,Platform"
  );
  const [delimiter, setDelimiter] = useState("auto");
  const [nested, setNested] = useState("json");
  const [protect, setProtect] = useState(false);
  const [bom, setBom] = useState(false);
  const [fileError, setFileError] = useState(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);

  // Derived, not stored: the result always matches the current input and options.
  const result = useMemo(() => {
    if (!input.trim()) return { output: "", error: null, warnings: [] };
    if (mode === "csv-to-json") {
      const r = csvToJson(input, { delimiter });
      return r.error ? { output: "", error: r.error, warnings: [] } : { output: r.json, error: null, warnings: r.warnings };
    }
    const r = jsonToCsv(input, { delimiter: delimiter === "auto" ? "," : delimiter, nested, formulaMode: protect ? "prefix" : "none" });
    return r.error ? { output: "", error: r.error, warnings: [] } : { output: r.csv, error: null, warnings: r.warnings };
  }, [input, mode, delimiter, nested, protect]);
  const { output, warnings } = result;
  const tooBigToShow = output.length > DISPLAY_MAX_CHARS;
  const error = fileError || result.error;

  const onPickFile = (f) => {
    if (!f) return;
    setFileError(null);
    if (f.size > MAX_INPUT_BYTES) {
      setFileError("That file is larger than 10 MB. Split it and convert the parts.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setInput(String(reader.result || ""));
    reader.onerror = () => setFileError("The browser could not read that file.");
    reader.readAsText(f, "utf-8");
  };

  const copy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setFileError("The browser blocked clipboard access. Select the output and copy it manually.");
    }
  };

  const download = () => {
    if (!output) return;
    const ext = mode === "csv-to-json" ? "json" : "csv";
    const type = mode === "csv-to-json" ? "application/json" : "text/csv";
    const blob = new Blob([mode === "json-to-csv" && bom ? "\uFEFF" + output : output], { type: type + ";charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `converted.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {[
            ["csv-to-json", "CSV → JSON"],
            ["json-to-csv", "JSON → CSV"],
          ].map(([m, label]) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setFileError(null);
                setInput(
                  m === "csv-to-json"
                    ? "name,role,department\nAva Chen,Designer,Product\nLiam Ortiz,Engineer,Platform"
                    : '[\n  { "name": "Ava Chen", "role": "Designer" },\n  { "name": "Liam Ortiz", "role": "Engineer" }\n]'
                );
              }}
              className={`h-10 rounded-lg px-4 text-xs font-medium transition ${
                mode === m ? "bg-amber-400 text-slate-950" : "border border-slate-700 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 px-4 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
        >
          <UploadCloud className="h-3.5 w-3.5" />
          Load a file
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.json,text/csv,application/json"
          className="hidden"
          onChange={(e) => onPickFile(e.target.files?.[0])}
        />
      </div>

      <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">
            {mode === "csv-to-json" ? "CSV input" : "JSON input"}
          </label>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} className={textareaClass} />
        </div>
        <div>
          <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">
            {mode === "csv-to-json" ? "JSON output" : "CSV output"}
          </label>
          {/* A textarea holding many megabytes makes the whole tab unresponsive, so big results are not shown: Copy and Download still deliver them in full. */}
          <textarea readOnly value={tooBigToShow ? "" : output} placeholder={tooBigToShow ? `The result is ${(output.length / 1e6).toFixed(1)} million characters, too large to show here without slowing your browser. Use Download or Copy to get all of it.` : ""} className={textareaClass} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
        <label className="flex items-center gap-1.5">
          Delimiter
          <select value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className="h-9 rounded border border-slate-700 bg-slate-950 px-2 text-slate-200">
            <option value="auto">{mode === "csv-to-json" ? "Auto-detect" : "Comma"}</option>
            {mode === "csv-to-json" && <option value=",">Comma</option>}
            <option value=";">Semicolon</option>
            <option value={"\t"}>Tab</option>
            <option value="|">Pipe</option>
          </select>
        </label>
        {mode === "json-to-csv" && (
          <>
            <label className="flex items-center gap-1.5">
              Nested values
              <select value={nested} onChange={(e) => setNested(e.target.value)} className="h-9 rounded border border-slate-700 bg-slate-950 px-2 text-slate-200">
                <option value="json">Keep as JSON text (lossless)</option>
                <option value="flatten">Flatten to columns (a.b)</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={protect} onChange={(e) => setProtect(e.target.checked)} className="h-4 w-4 accent-amber-400" />
              Protect against spreadsheet formulas
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={bom} onChange={(e) => setBom(e.target.checked)} className="h-4 w-4 accent-amber-400" />
              Add UTF-8 BOM (helps Excel show accents)
            </label>
          </>
        )}
      </div>

      {error && <p role="alert" className="mt-2 text-xs text-red-400">{error}</p>}
      {!error && warnings.length > 0 && (
        <ul role="status" className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-300">
          {warnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          onClick={download}
          disabled={!output}
          className="inline-flex h-12 items-center gap-2 rounded-lg bg-amber-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FileOutput className="h-4 w-4" />
          Download
        </button>
        <button
          onClick={copy}
          disabled={!output}
          className="inline-flex h-12 items-center rounded-lg border border-slate-700 px-5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {copied ? "Copied!" : "Copy to clipboard"}
        </button>
      </div>
    </div>
  );
}
