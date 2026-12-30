import StaticPageShell from "../components/StaticPageShell";
import { COMPONENTS, FFMPEG_BUILD } from "../lib/notices.mjs";
import { CONTACT_EMAIL, FALLBACK_CONTACT_EMAIL } from "../lib/site-config";

export const metadata = {
  title: "Open-source notices and licences | QuickZeta",
  description: "The open-source components QuickZeta uses, their licences, where their source code is, and how to ask for the source of the FFmpeg build.",
  alternates: { canonical: "https://quickzeta.com/open-source" },
};

export default function OpenSourcePage() {
  const email = CONTACT_EMAIL || FALLBACK_CONTACT_EMAIL;
  return (
    <StaticPageShell title="Open-source notices" eyebrow="Licences">
      <p>
        QuickZeta is built with open-source software. This page lists what is used, under which licence, where it runs, and where its source code can be found. It states facts about the software; it is not legal advice.
      </p>

      <section>
        <h2 className="text-lg font-semibold text-slate-100">Components</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Open-source components, versions, licences and source locations</caption>
            <thead><tr className="border-b border-slate-800 text-slate-400"><th scope="col" className="py-2 pr-3">Component</th><th scope="col" className="py-2 pr-3">Version</th><th scope="col" className="py-2 pr-3">Licence</th><th scope="col" className="py-2 pr-3">Where it runs</th><th scope="col" className="py-2">Source</th></tr></thead>
            <tbody>
              {COMPONENTS.map((c) => (
                <tr key={c.name} className="border-b border-slate-900 align-top">
                  <th scope="row" className="py-2 pr-3 font-medium text-slate-200">{c.name}</th>
                  <td className="py-2 pr-3">{c.version}</td><td className="py-2 pr-3">{c.license}</td><td className="py-2 pr-3">{c.runs}</td>
                  <td className="py-2"><a href={c.source} className="text-amber-400 underline underline-offset-2" rel="noopener noreferrer">{c.source.replace("https://", "")}</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="ffmpeg">
        <h2 className="text-lg font-semibold text-slate-100">FFmpeg (video trimmer and audio converter)</h2>
        <p className="mt-2">
          The video trimmer and the audio converter run FFmpeg, compiled to WebAssembly, in your browser. The binary ({"ffmpeg-core.wasm"}) is configured with <code>--enable-gpl</code> and with the libraries x264, x265, libvpx, LAME, Theora, Vorbis, Opus, zlib, libwebp, FreeType, FriBidi, libass and zimg, so it is distributed under the GNU General Public License. The files are served from this site and each one is checked against a built-in SHA-256 digest before it runs.
        </p>
        <p className="mt-2">The binary is identical to the file in the npm package <code>@ffmpeg/core</code> version 0.12.6. The build instructions at tag <code>{FFMPEG_BUILD.tag}</code> of <a href={FFMPEG_BUILD.repo} className="text-amber-400 underline underline-offset-2" rel="noopener noreferrer">{FFMPEG_BUILD.repo.replace("https://", "")}</a> pin these sources:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
          <li>Emscripten {FFMPEG_BUILD.emscripten}; FFmpeg {FFMPEG_BUILD.ffmpeg} (from github.com/FFmpeg/FFmpeg)</li>
          {FFMPEG_BUILD.libs.map(([n, v]) => <li key={n}>{n}: {v}</li>)}
        </ul>
        <p className="mt-2 text-xs text-slate-400">One item could not be confirmed: the binary reports that it includes zimg, but the build file at that tag does not name a zimg version. If you need the exact source for the binary you received, ask and it will be provided or identified.</p>
        <h3 className="mt-4 text-sm font-semibold text-slate-100">Written offer of source</h3>
        <p className="mt-1">
          If you would like the complete corresponding source code for the FFmpeg build served on this site, write to <a href={`mailto:${email}`} className="text-amber-400 underline underline-offset-2">{email}</a> and say which file you received. The source for this build is the upstream repository and sources named above.
        </p>
      </section>

      <section id="background-remover">
        <h2 className="text-lg font-semibold text-slate-100">Background remover (imgly)</h2>
        <p className="mt-2">
          The background remover loads <code>@imgly/background-removal</code> 1.7.0 unmodified from cdn.jsdelivr.net, together with model files from the library&apos;s own model host, the first time you use it. The library is published under the GNU Affero General Public License v3.0; its own text says it is free for use under that licence and that other licensing options are available from its authors. Its source code and licence text are at <a href="https://github.com/imgly/background-removal-js" className="text-amber-400 underline underline-offset-2" rel="noopener noreferrer">github.com/imgly/background-removal-js</a>. Your picture is processed in your browser and is not sent to QuickZeta.
        </p>
      </section>

      <section id="speech">
        <h2 className="text-lg font-semibold text-slate-100">Audio transcriber</h2>
        <p className="mt-2">The audio transcriber loads transformers.js 4.2.0 (Apache-2.0) from cdn.jsdelivr.net and the Whisper tiny English model files (Apache-2.0) from Hugging Face the first time you use it. Your audio is processed in your browser.</p>
      </section>
    </StaticPageShell>
  );
}
