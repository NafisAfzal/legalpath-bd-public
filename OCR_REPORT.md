# Local document evaluation · 22 December 2026

**Check the original even if no warning appears.** The Bangla digital text layer still differed in 30 edits after the spacing fix. Opting into OCR on page one produced zero edits on the same sample. The tiny English image had four errors despite escaping the confidence warning. The app now warns separately for small images and Bangla or damaged text layers. It never feeds extracted text to a rule.

## Reproduce

Run `npm run build`, then `node tests/ocr-evaluation.mjs` from the project root with Chrome installed. This run used Node 24.14.1 and Chrome 159.0.8154.113 on Windows, emulating 390 × 844. One synthetic four-line application per language was rendered repeatedly using bundled fonts. No real records or remote requests. Every fixture exercised the application through its file picker. The test rejects unexpected network requests, page errors, missing warnings and incorrect empty controls. A regression ceiling of 5% applies to these clean images, image-only PDFs with OCR, English digital text and OCR of both digital PDFs. This is a fixture threshold only.

The reference is in [the script](tests/ocr-evaluation.mjs). Input is 42 px printed text, 1120 × 360. The degraded JPEG is 560 × 180 with a 2° rotation, blur 0.8 px, 70% contrast and quality 0.48. Tiny is 300 × 96, further blurred at 0.7 px and quality 0.24. Scan embeds the clean PNG as a PDF. Digital uses Chrome PDF printing. Digital-ocr applies OCR to the same file. No-layer uses a scan without OCR. Blank is a white PNG. CER is 100 × Levenshtein edits divided by reference code points after NFC, trimming and folding whitespace. Each variant is a single observation. Denominators overlap, so a pooled estimate or confidence interval would mislead.

| Case | Bytes | Edits / reference | CER % | Low OCR confidence | Wall ms | CPU ms | Start / peak MiB | Samples |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| bn-digital | 54515 | 30 / 114 | 26.32 | — | 474 | 1112 | 461 / 473 | 4 |
| bn-digital-ocr | 54515 | 0 / 114 | 0.00 | — | 1763 | 3651 | 474 / 565 | 10 |
| bn-tiny | 2373 | 60 / 114 | 52.63 | yes | 1140 | 2363 | 498 / 574 | 7 |
| bn-clean | 55374 | 0 / 114 | 0.00 | — | 1137 | 2410 | 503 / 594 | 7 |
| bn-degraded | 6605 | 0 / 114 | 0.00 | — | 1039 | 2338 | 512 / 579 | 7 |
| bn-scan | 32537 | 0 / 114 | 0.00 | — | 1489 | 3170 | 512 / 617 | 9 |
| en-digital | 21790 | 0 / 130 | 0.00 | — | 232 | 503 | 535 / 545 | 3 |
| en-digital-ocr | 21790 | 0 / 130 | 0.00 | — | 1549 | 3204 | 537 / 603 | 9 |
| en-tiny | 2633 | 4 / 130 | 3.08 | — | 1308 | 2483 | 538 / 603 | 8 |
| en-clean | 57288 | 0 / 130 | 0.00 | — | 1272 | 2782 | 537 / 610 | 8 |
| en-degraded | 7862 | 0 / 130 | 0.00 | — | 1119 | 2440 | 539 / 606 | 7 |
| en-scan | 33217 | 0 / 130 | 0.00 | — | 1539 | 3013 | 541 / 606 | 9 |
| no-layer | 33217 | 0 (empty) | — | — | 218 | 452 | 546 / 553 | 3 |
| blank | 9384 | 0 (empty) | — | — | 780 | 1810 | 546 / 631 | 6 |

Wall time runs from clicking Extract through UI completion. CPU sums CDP deltas across surviving Chrome processes, including browser overhead, and may exceed wall time. Windows working sets are summed for this test browser's process IDs at start and finish and sampled about every 100 ms. Shared pages may count twice and short peaks may be missed. Baselines include earlier operations in the same browser. These figures cannot establish phone memory requirements.

## Investigation

Before the change, Bangla digital extraction required 55 edits (48.25%). PDF.js split words across text items and returned some NULs and visually ordered vowel signs. The reader no longer inserts a space at every item boundary. It retains line breaks, replaces invalid controls with a visible replacement character and recommends comparing OCR. It cannot reconstruct missing glyph mappings. A small-image notice applies if the longest side is under 400 px. Confidence below 75 or malformed text flags a separate warning. Both are heuristics.

The [reader tests](tests/reader.mjs) separately cover a stalled read with an accelerated timer, cancellation, invalid and dense PDFs, five and six pages, oversize input, preview cleanup and subsequent success. No handwriting, phone camera corpus, encrypted-PDF success, real scans or broad layout accuracy was established. The reader uses local vendor assets on demand. Offline access to those assets is outside the cache guarantee.
