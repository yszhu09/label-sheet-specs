# `label-sheet-specs`

[![CI](https://github.com/yszhu09/label-sheet-specs/actions/workflows/ci.yml/badge.svg)](https://github.com/yszhu09/label-sheet-specs/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

> Maintained by the team behind [LabelPDF.app](https://labelpdf.app) — free, zero-login, browser-local 1:1 vector PDF label generator.

Zero-dependency TypeScript, ESM/CJS, and raw JSON specifications for physical label sheets, thermal rolls, Amazon FBA FNSKU grids, and UN GHS chemical container formats — exact to millimeters and PostScript points (`1 mm = 72 / 25.4 pt`).

---

## Why This Exists

Every developer who builds a printable PDF label generator ends up reverse-engineering margin fractions (`0.1875"` vs `0.21875"`), converting inches to PostScript points, flipping top-left layout coordinates to PDF bottom-left coordinates, and debugging 1–2 mm printer feed drift.

`label-sheet-specs` provides:
- **18 verified physical label specs** in both TypeScript and standalone [`specs/*.json`](./specs) files (US Letter, ISO A4, Direct Thermal Rolls, Amazon FBA FNSKU, UN GHS / OSHA HazCom 2012).
- **Zero runtime dependencies** — works in Node.js (ESM + CJS), browsers, Cloudflare Workers, Deno, and Bun.
- **Pure geometry helpers** (`mmToPt`, `inToPt`, `computeCellBoxes`, `validateSpecBounds`) returning **both** top-left origin coordinates (for SVG/Canvas) and PDF bottom-left origin coordinates (for `pdf-lib`, `PDFKit`, `ReportLab`, etc.) with sub-millimeter X/Y calibration offset support.

---

## Install

```bash
npm install label-sheet-specs
```

Or consume any raw JSON spec directly from [`specs/`](./specs) in Python, Go, Rust, or Ruby.

---

## Quick Start (TypeScript / `pdf-lib`)

```ts
import {
  getSpec,
  computeCellBoxes,
  validateSpecBounds,
  mmToPt,
} from "label-sheet-specs";

const spec = getSpec("avery-5160");
if (!spec) throw new Error("Unknown spec");

// Verify every cell sits strictly inside the physical sheet
const check = validateSpecBounds(spec);
if (!check.valid) throw new Error(check.errors.join(", "));

// Optional 0.1 mm printer feed calibration (+X shifts right, +Y shifts down)
const offsetXmm = 1.2;
const offsetYmm = -0.8;

const boxes = computeCellBoxes(spec, offsetXmm, offsetYmm);

console.log({
  pagePt: [mmToPt(spec.pageWidthMm), mmToPt(spec.pageHeightMm)], // [612, 792]
  firstCellTopLeftMm: [boxes[0].xMm, boxes[0].yMm],
  firstCellPdfBottomLeftPt: [boxes[0].pdfXPt, boxes[0].pdfYPt],
  cellCount: boxes.length, // 30
});
```

---

## Included Specifications (18 Formats)

### US Letter Sheets (`215.9 × 279.4 mm` / `612 × 792 pt`)

| Spec ID | Layout | Label Size (mm) | Margin L / T (mm) | Gap H / V (mm) | Common Codes |
|---|---|---:|---:|---:|---|
| `avery-5160` | 3 × 10 (30-up) | `66.675 × 25.4` | `4.7625 / 12.7` | `3.175 / 0` | 5160, 5260, 5960, 8160 |
| `avery-5163` | 2 × 5 (10-up) | `101.6 × 50.8` | `3.96875 / 12.7` | `4.7625 / 0` | 5163, 8163, 5263, 5963 |
| `avery-5167` | 4 × 20 (80-up) | `44.45 × 12.7` | `7.14375 / 12.7` | `7.9375 / 0` | 5167, 8167, 5267 |
| `avery-5164` | 2 × 3 (6-up) | `101.6 × 84.6666` | `3.96875 / 12.7` | `4.7625 / 0` | 5164, 8164, 5264 |
| `avery-5161` | 2 × 10 (20-up) | `101.6 × 25.4` | `3.96875 / 12.7` | `4.7625 / 0` | 5161, 8161, 5261 |
| `avery-5162` | 2 × 7 (14-up) | `101.6 × 33.8666` | `3.96875 / 21.1666` | `4.7625 / 0` | 5162, 8162, 5262 |
| `avery-8160` | 3 × 10 (30-up) | `66.675 × 25.4` | `4.7625 / 12.7` | `3.175 / 0` | 8160 *(inkjet alias of 5160)* |
| `avery-22806` | 3 × 4 (12-up) | `50.8 × 50.8` | `15.875 / 19.05` | `15.875 / 12.7` | 22806, 22816 (2" × 2" square) |

### EU / UK ISO A4 Sheets (`210.0 × 297.0 mm` / `595.2756 × 841.8898 pt`)

| Spec ID | Layout | Label Size (mm) | Margin L / T (mm) | Gap H / V (mm) | Common Codes |
|---|---|---:|---:|---:|---|
| `avery-l7160` | 3 × 7 (21-up) | `63.5 × 38.1` | `7.25 / 15.15` | `2.5 / 0` | L7160, J8160, Herma 4615 |
| `avery-l7163` | 2 × 7 (14-up) | `99.1 × 38.1` | `4.65 / 15.15` | `2.5 / 0` | L7163, J8163 |
| `herma-4270` | 5 × 13 (65-up) | `38.1 × 21.2` | `4.75 / 10.7` | `2.5 / 0` | Herma 4270, Avery L7651 |
| `herma-4278` | 3 × 8 (24-up) | `70.0 × 37.0` | `0 / 0.5` | `0 / 0` | Herma 4278, 4678 (24-up A4) |

### Direct Thermal Rolls & Compliance Formats

| Spec ID | Layout | Page / Stock (mm) | Printable Cell (mm) | Margin L / T (mm) | Use Case |
|---|---|---:|---:|---:|---|
| `thermal-4x6` | 1 × 1 (1-up) | `101.6 × 152.4` | `95.25 × 146.05` | `3.175 / 3.175` | Rollo / Zebra / Munbyn 4"×6" shipping |
| `dymo-30252` | 1 × 1 (1-up) | `88.9 × 28.575` | `84.836 × 24.511` | `2.032 / 2.032` | Dymo® 30252 / 11352 address roll |
| `dymo-30334` | 1 × 1 (1-up) | `57.15 × 31.75` | `53.975 × 28.575` | `1.5875 / 1.5875` | Dymo® 30334 multi-purpose / FBA roll |
| `amazon-fnsku-30up` | 3 × 10 (30-up) | `215.9 × 279.4` | `66.675 × 25.4` | `4.7625 / 12.7` | Amazon FBA Code 128A 30-up sheet |
| `un-ghs-4x6` | 1 × 1 (1-up) | `101.6 × 152.4` | `95.25 × 146.05` | `3.175 / 3.175` | UN GHS / OSHA HazCom 4"×6" container |
| `un-ghs-letter-4up` | 2 × 2 (4-up) | `215.9 × 279.4` | `88.9 × 127.0` | `12.7 / 12.7` | UN GHS 4-up secondary container (5168-compatible) |

---

## Coordinate & Printer Calibration Offset Formula

PDF uses a **bottom-left origin** in PostScript points (`1 pt = 1/72 in`, `1 mm = 72 / 25.4 pt ≈ 2.8346456693 pt`), whereas physical print rulers and SVG previews use a **top-left origin** in millimeters.

For cell `(row, col)` with calibration offsets `(offsetXmm, offsetYmm)`:

```text
x_mm      = marginLeftMm + col * (labelWidthMm + gapHorizontalMm) + offsetXmm
y_mm      = marginTopMm  + row * (labelHeightMm + gapVerticalMm)  + offsetYmm

pdf_x_pt  = x_mm * (72 / 25.4)
pdf_y_pt  = (pageHeightMm - (y_mm + labelHeightMm)) * (72 / 25.4)
```

- **Sign convention**:
  - If your test print lands **1.2 mm too far left**, apply `offsetXmm = +1.2` to push ink right.
  - If your test print lands **0.8 mm too low**, apply `offsetYmm = -0.8` to lift ink up.
- Always print PDFs at **Actual Size (100% Scale)** — browser *"Fit to Printable Area"* introduces a ~95–97% cumulative vertical shrink that grows from Row 1 to Row 10. Need an instant 1:1 printable ruler test sheet? Generate one free at [labelpdf.app/printer-calibration](https://labelpdf.app/printer-calibration).

---

## API Reference

- `LABEL_SHEET_SPECS: readonly LabelSheetSpec[]` — All 18 specs.
- `SPECS_BY_ID: Readonly<Record<string, LabelSheetSpec>>` — Map keyed by canonical `id`.
- `getSpec(idOrCode: string): LabelSheetSpec | undefined` — Lookup by canonical ID (`"avery-5160"`) or compatible code (`"5160"`, `"L7160"`, `"30252"`).
- `listSpecIds(): string[]` — All canonical spec IDs.
- `mmToPt(mm)` / `ptToMm(pt)` / `inToPt(inches)` / `inToMm(inches)` — Exact unit converters.
- `computeCellBoxes(spec, offsetXmm?, offsetYmm?): ComputedCellBox[]` — Computes every cell in both top-left (`xMm`, `yMm`, `topLeftXPt`, `topLeftYPt`) and PDF bottom-left (`pdfXPt`, `pdfYPt`, `pdfWidthPt`, `pdfHeightPt`) coordinates.
- `validateSpecBounds(spec): SpecValidationResult` — Validates positive dimensions, non-negative margins/gutters, `labelsPerSheet === rows * columns`, and strict page bounds.

---

## Disclaimer & License

Independent community specification; Avery®, Dymo®, and Herma® are trademarks of their respective owners; not affiliated with or endorsed by them.

Licensed under the [MIT License](./LICENSE).
