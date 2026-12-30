import test from "node:test";
import assert from "node:assert/strict";
import { runFfmpegJob } from "../app/lib/ffmpeg-run.mjs";

function fake({ codes = [0], produce = true } = {}) {
  const fs = new Map(); let call = 0;
  return {
    fs,
    writeFile: async (n, d) => fs.set(n, d),
    deleteFile: async (n) => { if (!fs.delete(n)) throw new Error("ENOENT"); },
    readFile: async (n) => { if (!fs.has(n)) throw new Error("ENOENT"); return fs.get(n); },
    exec: async (args) => { const code = codes[call++] ?? 0; if (produce && code === 0) fs.set(args[args.length - 1], new Uint8Array([call])); return code; },
  };
}
const job = (f) => runFfmpegJob(f, { inputName: "in.wav", inputData: new Uint8Array([9]), outputName: "out.mp3", args: ["-i", "in.wav", "out.mp3"] });

test("returns the output of a successful job and cleans the file system", async () => {
  const f = fake(); const d = await job(f);
  assert.deepEqual([...d], [1]); assert.equal(f.fs.size, 0);
});
test("a failed job after a successful one never returns the earlier output", async () => {
  const f = fake({ codes: [0, 1] });
  await job(f);
  await assert.rejects(job(f), /exited with code 1/);
  assert.equal(f.fs.size, 0);
});
test("stale output left by an earlier crash is not returned when the new job fails", async () => {
  const f = fake({ codes: [1] }); f.fs.set("out.mp3", new Uint8Array([42]));
  await assert.rejects(job(f), /exited with code/);
});
test("an empty output is an error", async () => {
  const f = fake(); f.exec = async (a) => { f.fs.set(a[a.length - 1], new Uint8Array(0)); return 0; };
  await assert.rejects(job(f), /empty/);
});
