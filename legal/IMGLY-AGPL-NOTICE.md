# Background remover: @imgly/background-removal (AGPL-3.0)

## Verified facts
- The tool loads `@imgly/background-removal@1.7.0` **unmodified** from `https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm` at run time. Nothing from it is bundled into QuickZeta.
- The npm licence field reads "SEE LICENSE IN LICENSE.md"; `LICENSE.md` is the GNU Affero General Public License v3.0. The README states the library is "free for use under the AGPL License" and points to the authors for other licensing options.
- The ISNet model is MIT (source: github.com/xuebinqin/DIS, per the package's `ThirdPartyLicenses.json`). onnxruntime-web, lodash-es, ndarray and zod are MIT.
- Model and WebAssembly files are fetched on first use from the library's own model host (staticimgly.com by default). Images never leave the browser.

## What has been done technically
- A public notice with licence, version, source link and the "unmodified, loaded from jsDelivr" fact is on `/open-source`.
- The CSP allows only cdn.jsdelivr.net and the model hosts for this tool.

## What this does NOT settle (owner decisions; no licence has been bought or changed)
AGPL-3.0 has conditions about offering source code to people who interact with a modified or combined program over a network. Whether serving a page that loads this library triggers any obligation for QuickZeta's own source is a **legal question**. The options, none taken for you:
1. **Keep it and publish QuickZeta's source** under AGPL-compatible terms (free, but it is a proprietary-to-open commitment you must choose to make).
2. **Buy a commercial licence** from the authors (costs money, needs your approval).
3. **Remove the tool, or replace it** with a permissively licensed model: `Xenova/modnet` (MODNet, **Apache-2.0**, verified on its model card) runs through transformers.js, which the audio transcriber already loads. Trade-off: MODNet is a *portrait* matting model, so results on non-portrait subjects (products, animals) will be worse than ISNet. A replacement cannot be tested end to end in this sandbox because the model host is unreachable here, so it was **not** shipped.
