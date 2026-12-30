// Third-party components and their licences, as verified against the installed packages and the shipped binaries (see docs/LICENSES-AND-DEPENDENCIES.md).
// The public page /open-source and tests/notices.test.mjs both read this file, so the page cannot drift from what is shipped.
export const COMPONENTS = [
  { name: "Next.js", version: "16.5.3", license: "MIT", runs: "Build and page framework", source: "https://github.com/vercel/next.js" },
  { name: "React / React DOM", version: "19.2.4", license: "MIT", runs: "Page interface", source: "https://github.com/facebook/react" },
  { name: "Tailwind CSS", version: "4.x", license: "MIT", runs: "Styling (build time)", source: "https://github.com/tailwindlabs/tailwindcss" },
  { name: "lucide-react", version: "1.24.0", license: "ISC", runs: "Icons", source: "https://github.com/lucide-icons/lucide" },
  { name: "pdf-lib", version: "1.17.1", license: "MIT", runs: "PDF tools, in your browser", source: "https://github.com/Hopding/pdf-lib" },
  { name: "PDF.js (pdfjs-dist)", version: "6.5.438", license: "Apache-2.0", runs: "PDF previews and PDF compressor, in your browser", source: "https://github.com/mozilla/pdf.js" },
  { name: "JSZip", version: "3.10.1", license: "MIT OR GPL-3.0-or-later (used under MIT)", runs: "ZIP files, in your browser", source: "https://github.com/Stuk/jszip" },
  { name: "qrcode", version: "1.5.4", license: "MIT", runs: "QR codes, in your browser", source: "https://github.com/soldair/node-qrcode" },
  { name: "gif.js", version: "0.2.0", license: "MIT", runs: "GIF encoding, in your browser", source: "https://github.com/jnordberg/gif.js" },
  { name: "@vercel/analytics", version: "2.0.1", license: "MIT", runs: "Only on the Vercel deployment, only if analytics is enabled", source: "https://github.com/vercel/analytics" },
  { name: "@ffmpeg/ffmpeg (wrapper)", version: "0.12.6", license: "MIT", runs: "Video trimmer and audio converter, in your browser", source: "https://github.com/ffmpegwasm/ffmpeg.wasm" },
  { name: "@ffmpeg/util", version: "0.12.1", license: "MIT", runs: "Helper for the FFmpeg wrapper", source: "https://github.com/ffmpegwasm/ffmpeg.wasm" },
  { name: "FFmpeg core (ffmpeg-core.wasm, from @ffmpeg/core 0.12.6)", version: "FFmpeg 5.1 series", license: "GPL (the binary is configured with --enable-gpl)", runs: "Video trimmer and audio converter, in your browser", source: "https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.12.6" },
  { name: "@imgly/background-removal", version: "1.7.0", license: "AGPL-3.0", runs: "Background remover, in your browser; loaded from cdn.jsdelivr.net", source: "https://github.com/imgly/background-removal-js" },
  { name: "ISNet background-removal model (used by the imgly library)", version: "as distributed by imgly", license: "MIT (as stated in the imgly package's third-party notices)", runs: "Background remover, in your browser; downloaded on first use", source: "https://github.com/xuebinqin/DIS" },
  { name: "@huggingface/transformers (transformers.js)", version: "4.2.0", license: "Apache-2.0", runs: "Audio transcriber, in your browser; loaded from cdn.jsdelivr.net", source: "https://github.com/huggingface/transformers.js" },
  { name: "Xenova/whisper-tiny.en (speech model)", version: "model files from Hugging Face", license: "Apache-2.0", runs: "Audio transcriber, in your browser; downloaded on first use", source: "https://huggingface.co/Xenova/whisper-tiny.en" },
];

// Library pins read from the Dockerfile at tag v0.12.6 of github.com/ffmpegwasm/ffmpeg.wasm (the repository that builds the core).
export const FFMPEG_BUILD = {
  repo: "https://github.com/ffmpegwasm/ffmpeg.wasm",
  tag: "v0.12.6",
  emscripten: "3.1.40",
  ffmpeg: "n5.1.3",
  libs: [
    ["x264", "branch 4-cores of github.com/ffmpegwasm/x264"], ["x265", "3.4"], ["libvpx", "v1.9.0"], ["lame (MP3)", "master of github.com/ffmpegwasm/lame"],
    ["libogg", "v1.3.4"], ["libtheora", "v1.1.1"], ["libopus", "v1.3.1"], ["libvorbis", "v1.3.3"], ["zlib", "v1.2.11"], ["libwebp", "v1.1.0"],
    ["freetype2", "VER-2-10-4"], ["fribidi", "v1.0.9"], ["harfbuzz", "5.2.0"], ["libass", "0.15.0"],
  ],
  // The shipped binary reports --enable-libzimg, which the Dockerfile at tag v0.12.6 does not enable, so the exact zimg version could not be confirmed.
  unconfirmed: ["zimg (reported by the binary; no pin found at tag v0.12.6)"],
};
