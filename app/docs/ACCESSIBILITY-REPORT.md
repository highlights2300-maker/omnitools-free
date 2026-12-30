# Accessibility report

## Automated
- axe-core 4.10.3, rules wcag2a, wcag2aa, wcag21aa, wcag22aa and best-practice, desktop viewport, all 44 tool pages: **0 violations** (`test-logs/matrix-final.json`). Started at: colour contrast on all 44 pages, form labels on 19, select names on 7, a scrollable region, an empty table header.
- Lighthouse accessibility 100 on the 5 pages measured.
- Keyboard: on each of the 44 pages at phone and desktop width the first Tab stop is a focusable control (the hash output boxes are focusable and labelled).

## What changed
Lifted two text greys to meet 4.5:1; darker greys on white document previews; an `aria-label` on every unlabeled number/date/select in invoice, quote, receipt, proposal, contract, timesheet, unit and colour tools; a runtime label linker for plain label/input pairs; labelled password output; `role=alert` for errors in the compressor, converter and CSV tools.

## Not covered
Screen reader testing (NVDA, VoiceOver, TalkBack) was not performed; reflow at 400% zoom, forced-colours mode, touch target size on real devices, drag-and-drop alternatives for every reordering control, and captions/alternatives for media output were not audited. Automated tools find roughly a third of accessibility problems; treat this as a floor.
