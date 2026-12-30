"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Play, Pause, Square, Volume2, AlertTriangle } from "lucide-react";
import { chunkText, selectableVoices, canSpeakWith } from "../../lib/tts-utils.mjs";

const textareaClass =
  "h-48 w-full resize-none rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-sm text-slate-100 outline-none transition focus:border-violet-400/50";
const selectClass =
  "h-12 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-violet-400/50";

// Browser voices as an external store: no setState-in-effect, stable snapshot between changes.
let cachedKey = "";
let cachedVoices = [];
function subscribeVoices(cb) {
  if (!window.speechSynthesis) return () => {};
  window.speechSynthesis.addEventListener?.("voiceschanged", cb);
  return () => window.speechSynthesis.removeEventListener?.("voiceschanged", cb);
}
function getVoices() {
  const list = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  const key = list.map((v) => v.voiceURI + v.localService).join("|");
  if (key !== cachedKey) { cachedKey = key; cachedVoices = list; }
  return cachedVoices;
}
const noVoices = [];

export default function TextToSpeechClient() {
  const [text, setText] = useState(
    "Type or paste any text here, choose a voice, and press Play to hear it read aloud."
  );
  const allVoices = useSyncExternalStore(subscribeVoices, getVoices, () => noVoices);
  const supported = useSyncExternalStore(() => () => {}, () => !!window.speechSynthesis, () => true);
  const [allowOnline, setAllowOnline] = useState(false);
  const [voiceURI, setVoiceURI] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState(null);
  const runRef = useRef(0); // identifies the current playback; callbacks from older playbacks are ignored

  const voices = selectableVoices(allVoices, allowOnline);
  const voice = voices.find((v) => v.voiceURI === voiceURI) || voices[0] || null;
  const localCount = allVoices.filter((v) => v.localService).length;
  const onlineCount = allVoices.length - localCount;

  useEffect(() => () => {
    runRef.current += 1;
    window.speechSynthesis?.cancel();
  }, []);

  const reset = () => { setSpeaking(false); setPaused(false); };

  const stop = () => {
    runRef.current += 1;
    window.speechSynthesis.cancel();
    reset();
  };

  const speak = () => {
    setNotice(null);
    if (!supported || !text.trim()) return;
    // Never fall back to the browser's default voice: it may be an online one.
    if (!canSpeakWith(voice, allowOnline)) {
      setNotice("No on-device voice is available in this browser. Install a system voice, try another browser, or opt in to online voices below.");
      return;
    }
    window.speechSynthesis.cancel();
    const run = ++runRef.current;
    const chunks = chunkText(text);
    chunks.forEach((chunk, i) => {
      const u = new SpeechSynthesisUtterance(chunk);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = rate;
      u.pitch = pitch;
      if (i === 0) u.onstart = () => { if (runRef.current === run) { setSpeaking(true); setPaused(false); } };
      u.onend = () => { if (runRef.current === run && i === chunks.length - 1) reset(); };
      u.onerror = (e) => {
        if (runRef.current !== run) return;
        if (e.error !== "canceled" && e.error !== "interrupted") setNotice("The browser could not speak this text (" + (e.error || "unknown error") + ").");
        reset();
      };
      window.speechSynthesis.speak(u);
    });
  };

  const togglePause = () => {
    if (!speaking) return;
    if (paused) { window.speechSynthesis.resume(); setPaused(false); }
    else { window.speechSynthesis.pause(); setPaused(true); }
  };

  const chooseVoice = (uri) => {
    if (speaking) stop(); // a running reading keeps the old voice, so stop it and let the person press Play again
    setVoiceURI(uri);
  };

  const toggleOnline = (checked) => {
    if (speaking) stop();
    setAllowOnline(checked);
    setVoiceURI("");
  };

  if (!supported) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 text-sm text-slate-400">
        Your browser doesn&apos;t support the built-in speech synthesis feature this tool relies on. Try a
        recent version of Chrome, Edge, Safari, or Firefox.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={textareaClass}
        placeholder="Type or paste text here…"
      />

      <div className="mt-4">
        <label htmlFor="tts-voice" className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Voice</label>
        <select
          id="tts-voice"
          value={voice?.voiceURI || ""}
          onChange={(e) => chooseVoice(e.target.value)}
          disabled={voices.length === 0}
          className={selectClass}
        >
          {voices.length === 0 && <option value="">No voice available</option>}
          {voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} ({v.lang}) — {v.localService ? "on this device" : "ONLINE voice"}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[11px] text-slate-500">
          {localCount} on-device voice{localCount === 1 ? "" : "s"} found{onlineCount > 0 ? `; ${onlineCount} online voice${onlineCount === 1 ? "" : "s"} hidden` : ""}.
        </p>
      </div>

      <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950/40 p-3">
        <label className="flex items-start gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={allowOnline}
            onChange={(e) => toggleOnline(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-violet-400"
          />
          <span>
            Allow online voices
            <span className="mt-0.5 block text-[11px] text-slate-500">
              Off by default. Some browser voices (for example in Chrome and Edge) are processed by an online service run by the browser or device maker.
              If you turn this on and pick an online voice, the text you play is sent to that service and QuickZeta cannot see or control what it does with it.
            </span>
          </span>
        </label>
        {allowOnline && voice && !voice.localService && (
          <p role="status" className="mt-2 flex items-start gap-1.5 text-[11px] text-amber-300">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
            The selected voice is an online voice. Your text will leave this device when you press Play.
          </p>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">
            Speed — {rate.toFixed(1)}x
          </label>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="h-12 w-full accent-violet-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">
            Pitch — {pitch.toFixed(1)}
          </label>
          <input
            type="range"
            min="0"
            max="2"
            step="0.1"
            value={pitch}
            onChange={(e) => setPitch(Number(e.target.value))}
            className="h-12 w-full accent-violet-400"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {!speaking ? (
          <button
            onClick={speak}
            disabled={!text.trim() || !voice}
            className="inline-flex h-12 items-center gap-2 rounded-lg bg-violet-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-violet-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            Play
          </button>
        ) : (
          <button
            onClick={togglePause}
            className="inline-flex h-12 items-center gap-2 rounded-lg bg-violet-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-violet-300"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            {paused ? "Resume" : "Pause"}
          </button>
        )}
        <button
          onClick={stop}
          disabled={!speaking}
          className="inline-flex h-12 items-center gap-2 rounded-lg border border-slate-700 px-5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Square className="h-4 w-4" />
          Stop
        </button>
      </div>
      {notice && <p role="alert" className="mt-3 text-xs text-red-400">{notice}</p>}
      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-600">
        <Volume2 className="h-3 w-3" />
        Available voices depend on your device and browser — more voices usually means better quality.
      </p>
    </div>
  );
}
