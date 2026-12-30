import test from "node:test";
import assert from "node:assert/strict";
import { chunkText, selectableVoices, canSpeakWith } from "../app/lib/tts-utils.mjs";

test("empty text gives no chunks", () => { assert.deepEqual(chunkText("  \n "), []); });
test("short text stays one chunk", () => { assert.deepEqual(chunkText("Hello world."), ["Hello world."]); });
test("long text is split on sentences, every chunk <= 220 and nothing is lost", () => {
  const text = Array.from({ length: 60 }, (_, i) => `This is sentence number ${i + 1}, and it has a few words.`).join(" ");
  const chunks = chunkText(text);
  assert.ok(chunks.length > 5); assert.ok(chunks.every((c) => c.length <= 220));
  assert.equal(chunks.join(" ").replace(/\s+/g, " "), text.replace(/\s+/g, " "));
});
test("one giant sentence is split at commas/spaces without loss", () => {
  const text = Array.from({ length: 120 }, (_, i) => `word${i}`).join(" ");
  const chunks = chunkText(text); assert.ok(chunks.every((c) => c.length <= 220)); assert.equal(chunks.join(" "), text);
});
test("unicode and CJK punctuation are kept intact (short sentences are merged up to the limit)", () => { const src = "こんにちは。元気ですか？Привет! 🙂"; const c = chunkText(src); assert.equal(c.join(" ").replace(/\s/g, ""), src.replace(/\s/g, "")); assert.ok(c.every((x) => x.length <= 220)); });
test("online voices are filtered unless opted in", () => {
  const vs = [{ name: "A", localService: true }, { name: "B", localService: false }];
  assert.deepEqual(selectableVoices(vs, false).map((v) => v.name), ["A"]);
  assert.deepEqual(selectableVoices(vs, true).map((v) => v.name), ["A", "B"]);
  assert.equal(canSpeakWith(vs[1], false), false); assert.equal(canSpeakWith(vs[1], true), true); assert.equal(canSpeakWith(undefined, true), false);
});
