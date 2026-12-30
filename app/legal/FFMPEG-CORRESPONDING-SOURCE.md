# FFmpeg: corresponding source and written offer

Applies to: `public/ffmpeg/wasm/ffmpeg-core.wasm` (served in 4 parts) and `public/ffmpeg/ffmpeg-core.js`, used by the Video Trimmer and Audio Converter.

## Verified facts
| Fact | How it was verified |
|---|---|
| The two files are byte-identical to `@ffmpeg/core@0.12.6` from the npm registry. | `sha256` of the shipped files compared with the extracted npm tarball. |
| The binary is configured with `--enable-gpl --enable-libx264 --enable-libx265 --enable-libvpx --enable-libmp3lame --enable-libtheora --enable-libvorbis --enable-libopus --enable-zlib --enable-libwebp --enable-libfreetype --enable-libfribidi --enable-libass --enable-libzimg`. | `strings` on the binary (the configuration string is embedded). |
| It is the FFmpeg 5.1 series (libavcodec 59.37.100). | Embedded version strings. Matches `FFMPEG_VERSION=n5.1.3` in the build file. |
| The npm package metadata calls `@ffmpeg/core` "MIT". The binary it contains is GPL because of `--enable-gpl` and the GPL libraries (x264, x265). | The package label covers the wrapper code, not the compiled FFmpeg. Treat the binary as GPL. |

## Build inputs pinned at tag v0.12.6 of github.com/ffmpegwasm/ffmpeg.wasm (Dockerfile)
Emscripten 3.1.40; FFmpeg n5.1.3; x264 (branch 4-cores, ffmpegwasm fork); x265 3.4; libvpx v1.9.0; lame (master, ffmpegwasm fork); ogg v1.3.4; theora v1.1.1; opus v1.3.1; vorbis v1.3.3; zlib v1.2.11; libwebp v1.1.0; freetype2 VER-2-10-4; fribidi v1.0.9; harfbuzz 5.2.0; libass 0.15.0.

## What could NOT be confirmed
The binary reports `--enable-libzimg`, but the Dockerfile at tag v0.12.6 does not build zimg. So either the npm package was built from a slightly different commit than the tag, or the tag's file is incomplete. Until that is resolved with the upstream maintainers, "the corresponding source for the exact binary" is **the upstream repository at v0.12.6 plus the zimg source it was built with, which is unidentified**. This is stated on the public `/open-source` page rather than hidden.

## Written offer (also on /open-source)
"If you would like the complete corresponding source code for the FFmpeg build served on this site, write to the contact address on the Contact page and say which file you received."

## Owner decisions (not made here)
1. Whether to keep the GPL FFmpeg build, to ask upstream which commit produced the npm artefact, or to replace it with a self-built LGPL-only build (no x264/x265; MP4/H.264 export and some codecs would be lost). A replacement needs a Docker/Emscripten build, which this sandbox cannot run.
2. Whether to host a mirror of the source on a repository you control (recommended: a public repository with the Dockerfile and a README pointing to the exact commits).
3. Whether to seek legal advice on the GPL obligations of serving the binary alongside the site's own code.
