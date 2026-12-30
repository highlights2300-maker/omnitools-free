// Pure helpers for the text-to-speech tool (unit-tested).

// Split text into speakable chunks. Browsers (notably Chrome) can silently stop long
// utterances, so we queue sentence-sized pieces instead of one huge utterance.
export function chunkText(text, max = 220) {
  const clean = String(text).replace(/\r\n?/g, "\n").trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?\n。！？]+[.!?。！？]*\s*|\n+/g) || [clean];
  const chunks = [];
  let cur = "";
  const push = () => { if (cur.trim()) chunks.push(cur.trim()); cur = ""; };
  for (const s of sentences) {
    if (s.length > max) {
      push();
      // very long sentence: break at commas/spaces
      let rest = s;
      while (rest.length > max) {
        let cut = rest.lastIndexOf(",", max);
        if (cut < max * 0.4) cut = rest.lastIndexOf(" ", max);
        if (cut < max * 0.4) cut = max;
        chunks.push(rest.slice(0, cut + 1).trim());
        rest = rest.slice(cut + 1);
      }
      cur = rest;
      continue;
    }
    if ((cur + s).length > max) push();
    cur += s;
  }
  push();
  return chunks.filter(Boolean);
}

// Which voices may be used. Online voices are excluded unless the person opted in.
export function selectableVoices(voices, allowOnline) {
  return voices.filter((v) => v.localService || allowOnline);
}
export function canSpeakWith(voice, allowOnline) {
  return !!voice && (voice.localService === true || allowOnline === true);
}
