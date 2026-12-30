// SIMULATED speech engine: headless Chromium has no real voices, so window.speechSynthesis is replaced by
// a recording mock. This verifies QuickZeta's logic (voice filtering, opt-in, chunking, controls),
// NOT real audio output or what a real browser voice does with the text.
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0;
const log = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };

const mock = (voices) => `(() => {
  const voices = ${JSON.stringify(voices)};
  const calls = { speak: [], cancel: 0, pause: 0, resume: 0 };
  window.__tts = calls;
  window.SpeechSynthesisUtterance = function (text) { this.text = text; };
  const listeners = {};
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    getVoices: () => voices,
    addEventListener: (n, f) => { (listeners[n] ||= []).push(f); },
    removeEventListener: () => {},
    speak(u) { calls.speak.push({ text: u.text, voice: u.voice && u.voice.voiceURI, lang: u.lang, rate: u.rate });
      const n = calls.speak.length; setTimeout(() => { u.onstart && u.onstart(); }, 5 + (n - 1) * 400); setTimeout(() => { u.onend && u.onend(); }, n * 400); },
    cancel() { calls.cancel++; }, pause() { calls.pause++; }, resume() { calls.resume++; },
  } });
})();`;
const V = [
  { voiceURI: "local-a", name: "Local A", lang: "en-US", localService: true },
  { voiceURI: "local-b", name: "Local B", lang: "fr-FR", localService: true },
  { voiceURI: "online-c", name: "Online C", lang: "en-GB", localService: false },
];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

// --- scenario 1: local + online voices present
let ctx = await browser.newContext(); let page = await ctx.newPage();
await page.addInitScript(mock(V));
await page.goto(BASE + "/tools/text-to-speech", { waitUntil: "networkidle" });
let options = await page.$$eval("#tts-voice option", (o) => o.map((x) => x.textContent));
log(options.length === 2 && !options.some((o) => /Online C/.test(o)), `default list shows only on-device voices ${JSON.stringify(options)}`);
log(await page.locator("#tts-voice").inputValue() === "local-a", "default selected voice is a local voice");
await page.locator("textarea").fill(Array.from({ length: 40 }, (_, i) => `Sentence number ${i + 1} is here.`).join(" "));
await page.getByRole("button", { name: /^play$/i }).click();
await page.getByRole("button", { name: /pause/i }).waitFor({ timeout: 3000 });
let c = await page.evaluate(() => window.__tts);
log(c.speak.length > 3 && c.speak.every((s) => s.voice === "local-a"), `long text queued as ${c.speak.length} chunks, each with the explicit local voice`);
log(c.speak.every((s) => s.text.length <= 220), "every chunk <= 220 characters");
// pause / resume / stop
await page.getByRole("button", { name: /pause/i }).click();
c = await page.evaluate(() => window.__tts);
log(c.pause === 1, `pause reached the speech engine (pause calls: ${c.pause})`);
await page.getByRole("button", { name: /resume/i }).click();
c = await page.evaluate(() => window.__tts);
log(c.resume === 1, `resume reached the speech engine (resume calls: ${c.resume})`);
const cancelsBefore = c.cancel;
await page.getByRole("button", { name: /^stop$/i }).click();
c = await page.evaluate(() => window.__tts);
log(c.cancel > cancelsBefore, "stop cancels the queue");
// voice switching while speaking stops the reading
await page.getByRole("button", { name: /^play$/i }).click(); await page.getByRole("button", { name: /pause/i }).waitFor({ timeout: 3000 });
const cancelsBeforeSwitch = (await page.evaluate(() => window.__tts)).cancel;
await page.locator("#tts-voice").selectOption("local-b");
log((await page.evaluate(() => window.__tts)).cancel > cancelsBeforeSwitch, "switching voice mid-speech stops the old reading");
await page.getByRole("button", { name: /^play$/i }).click(); await page.waitForTimeout(100);
c = await page.evaluate(() => window.__tts);
log(c.speak[c.speak.length - 1].voice === "local-b" && c.speak[c.speak.length - 1].lang === "fr-FR", "after switching, the new voice and language are used");
// opt-in for online voices
await page.getByRole("button", { name: /^stop$/i }).click().catch(() => {});
await page.getByLabel(/allow online voices/i).check();
options = await page.$$eval("#tts-voice option", (o) => o.map((x) => x.textContent));
log(options.some((o) => /ONLINE voice/.test(o)), "after opting in, online voices appear and are labelled ONLINE");
await page.locator("#tts-voice").selectOption("online-c");
log(await page.getByText(/text will leave this device/i).isVisible(), "choosing an online voice shows a clear warning");
await page.getByLabel(/allow online voices/i).uncheck();
log(!(await page.$$eval("#tts-voice option", (o) => o.map((x) => x.textContent))).some((o) => /Online C/.test(o)), "opting out hides online voices again");
await ctx.close();

// --- scenario 2: ONLY online voices exist -> never speak without opt-in
ctx = await browser.newContext(); page = await ctx.newPage();
await page.addInitScript(mock([V[2]]));
await page.goto(BASE + "/tools/text-to-speech", { waitUntil: "networkidle" });
log(await page.getByRole("button", { name: /^play$/i }).isDisabled(), "no on-device voice: Play is disabled");
c = await page.evaluate(() => window.__tts);
log(c.speak.length === 0, "no on-device voice: nothing was spoken (no silent fallback to default/online voice)");
await ctx.close();

// --- scenario 3: no speech API at all
ctx = await browser.newContext(); page = await ctx.newPage();
await page.addInitScript("delete window.speechSynthesis; Object.defineProperty(window,'speechSynthesis',{value:undefined,configurable:true});");
await page.goto(BASE + "/tools/text-to-speech", { waitUntil: "networkidle" });
log(await page.getByText(/doesn.t support the built-in speech/i).isVisible(), "unsupported browser: clear message");
await browser.close();
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
