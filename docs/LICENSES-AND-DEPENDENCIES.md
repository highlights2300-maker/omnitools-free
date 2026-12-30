# Licences and dependencies

Machine-readable: `docs/sbom/sbom-production.cdx.json` (CycloneDX 1.x, production dependencies) and `docs/sbom/licenses-production.json` (81 packages). Generated 29 Dec 2026 with `@cyclonedx/cyclonedx-npm` and `license-checker-rseidelsohn`.

## Production dependency licences (81 packages)
MIT 55, ISC 11, Apache-2.0 7, LGPL-3.0-or-later 2, CC-BY-4.0 1, (MIT OR GPL-3.0-or-later) 1, (MIT AND Zlib) 1, BSD-3-Clause 1, 0BSD 1, plus this project (UNLICENSED = no public licence granted).
- **LGPL-3.0-or-later: `@img/sharp-libvips-*`** are optional native pieces of Next.js image tooling used on the server at build/run time on some hosts; they are not sent to browsers. The static Cloudflare export does not include them.
- **CC-BY-4.0: `caniuse-lite`** is browser-support data used at build time (attribution is in its package).
- **jszip is (MIT OR GPL-3.0-or-later)** - used under MIT.

## Code and models served to visitors
| Component | Licence | Where | Obligation / note |
|---|---|---|---|
| FFmpeg core (`@ffmpeg/core` 0.12.x single-thread wasm, built with libx264, libx265, libvpx, lame, vorbis, opus, webp, ass...) | **GPL-2.0-or-later** (build uses `--enable-gpl`) | `/ffmpeg/wasm/*` (video trimmer, audio converter, slideshow, noise remover) | Distributing a GPL binary to browsers needs a licence notice and an offer of the corresponding source. Source: FFmpeg (ffmpeg.org) and the ffmpeg.wasm project (github.com/ffmpegwasm/ffmpeg.wasm), version matching `@ffmpeg/core` in `package-lock.json`. A notice page is **not yet in the site** (OWNER/legal action, see EXTERNAL-REQUIREMENTS). |
| `@ffmpeg/ffmpeg` wrapper | MIT | `/ffmpeg/ffmpeg.js` | keep notice |
| pdf.js (`pdfjs-dist`) | Apache-2.0 | `/vendor/pdfjs/` | keep notice |
| gif.js 0.2.0 | MIT | `/vendor/gifjs/` | keep notice |
| pdf-lib, qrcode, jszip, lucide-react, React, Next.js | MIT | bundled | keep notices |
| `@imgly/background-removal` 1.7.0 | **AGPL-3.0** (verified from the package LICENSE.md; the authors offer other licensing) | loaded unmodified from jsDelivr | **Owner decision**: see `legal/IMGLY-AGPL-NOTICE.md`. ISNet model: MIT (source github.com/xuebinqin/DIS) |
| `@huggingface/transformers` 4.2.0 and `Xenova/whisper-tiny.en` | Apache-2.0 library; Apache-2.0 model (verified on the model card; base `openai/whisper-tiny.en` is also Apache-2.0) | jsDelivr / Hugging Face at runtime | keep notices (on `/open-source`) |

## Patents
H.264, H.265 and MP3 encoders are used by the video and audio tools. Patent licensing for these formats has not been reviewed. This is a legal question I cannot settle.

FFmpeg: see `legal/FFMPEG-CORRESPONDING-SOURCE.md` and `/open-source`. The shipped core is byte-identical to `@ffmpeg/core@0.12.6`; its npm label says MIT but the binary is GPL (`--enable-gpl`, x264, x265). **One gap is unresolved:** the binary reports `--enable-libzimg` but the upstream v0.12.6 build file does not build zimg.

## No-cost replacement proposal for the background remover (NOT shipped)
`Xenova/modnet` (MODNet, Apache-2.0, verified on its model card) via transformers.js, which the transcriber already uses. Trade-off: portrait matting only. It could not be tested here because the model host is unreachable, so it was not shipped.

## Review status
No legal advice is given. Items marked in bold need your decision.
