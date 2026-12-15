import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import {
  IN_TO_MM,
  IN_TO_PT,
  LABEL_SHEET_SPECS,
  MM_TO_PT,
  PT_TO_MM,
  SPECS_BY_ID,
  TRADEMARK_DISCLAIMER,
  computeCellBoxes,
  getSpec,
  inToMm,
  inToPt,
  listSpecIds,
  mmToPt,
  ptToMm,
  validateSpecBounds,
} from "../dist/esm/index.js";

const require = createRequire(import.meta.url);
const cjs = require("../dist/cjs/index.js");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const SPECS_DIR = path.join(REPO_ROOT, "specs");

describe("label-sheet-specs: Unit Conversions & Coordinate Math", () => {
  it("converts exact SI millimeters and inches to PostScript points (72 pt/in)", () => {
    assert.equal(IN_TO_MM, 25.4);
    assert.equal(IN_TO_PT, 72);
    assert.ok(Math.abs(MM_TO_PT - 72 / 25.4) < 1e-12);
    assert.ok(Math.abs(PT_TO_MM - 25.4 / 72) < 1e-12);

    assert.ok(Math.abs(mmToPt(25.4) - 72) < 1e-9);
    assert.ok(Math.abs(ptToMm(72) - 25.4) < 1e-9);
    assert.equal(inToPt(8.5), 612);
    assert.equal(inToPt(11), 792);
    assert.ok(Math.abs(inToMm(1) - 25.4) < 1e-12);
    assert.ok(Math.abs(mmToPt(215.9) - 612) < 1e-6);
    assert.ok(Math.abs(mmToPt(279.4) - 792) < 1e-6);
    assert.ok(Math.abs(mmToPt(101.6) - 288) < 1e-6);
    assert.ok(Math.abs(mmToPt(152.4) - 432) < 1e-6);

    assert.throws(() => mmToPt(Number.NaN), RangeError);
    assert.throws(() => inToPt(Number.POSITIVE_INFINITY), RangeError);
  });

  it("computes exact Avery 5160 top-left and PDF bottom-left coordinates + calibration offsets", () => {
    const spec = getSpec("avery-5160");
    assert.ok(spec, "avery-5160 spec must exist");

    const cells = computeCellBoxes(spec, 0, 0);
    assert.equal(cells.length, 30);

    // Row 0, Col 0: top edge at 0.5" (36 pt), height 1" (72 pt) => PDF Y bottom = 792 - 36 - 72 = 684 pt
    assert.equal(cells[0].row, 0);
    assert.equal(cells[0].col, 0);
    assert.ok(Math.abs(cells[0].xMm - 4.7625) < 1e-6);
    assert.ok(Math.abs(cells[0].yMm - 12.7) < 1e-6);
    assert.ok(Math.abs(cells[0].topLeftXPt - 13.5) < 1e-6); // 0.1875" * 72 = 13.5 pt
    assert.ok(Math.abs(cells[0].topLeftYPt - 36) < 1e-6);
    assert.ok(Math.abs(cells[0].pdfXPt - 13.5) < 1e-6);
    assert.ok(Math.abs(cells[0].pdfYPt - 684) < 1e-6);
    assert.ok(Math.abs(cells[0].pdfWidthPt - 189) < 1e-6); // 2.625" * 72 = 189 pt
    assert.ok(Math.abs(cells[0].pdfHeightPt - 72) < 1e-6);

    // Row 9, Col 2 (index 29): bottom edge at 0.5" (36 pt) from page bottom
    assert.equal(cells[29].row, 9);
    assert.equal(cells[29].col, 2);
    assert.ok(Math.abs(cells[29].pdfYPt - 36) < 1e-6);

    // Calibration offset: +1.2 mm right, -0.8 mm up
    const shifted = computeCellBoxes(spec, 1.2, -0.8);
    assert.ok(Math.abs(shifted[0].xMm - (cells[0].xMm + 1.2)) < 1e-9);
    assert.ok(Math.abs(shifted[0].yMm - (cells[0].yMm - 0.8)) < 1e-9);
    assert.ok(Math.abs(shifted[0].pdfXPt - (cells[0].pdfXPt + mmToPt(1.2))) < 1e-6);
    // Negative Y offset shifts content UP => increases PDF bottom-left Y
    assert.ok(Math.abs(shifted[0].pdfYPt - (cells[0].pdfYPt + mmToPt(0.8))) < 1e-6);
  });

  it("rejects out-of-bounds or invalid specs in validateSpecBounds", () => {
    const base = getSpec("avery-5160");
    assert.ok(base);

    const overflowRes = validateSpecBounds({
      ...base,
      labelWidthMm: 80, // 3 * 80 > 215.9
    });
    assert.equal(overflowRes.valid, false);
    assert.ok(overflowRes.errors.some((e) => e.includes("exceeds pageWidthMm")));

    const negGapRes = validateSpecBounds({
      ...base,
      gapHorizontalMm: -1,
    });
    assert.equal(negGapRes.valid, false);
    assert.ok(negGapRes.errors.some((e) => e.includes("gapHorizontalMm")));

    const badCountRes = validateSpecBounds({
      ...base,
      labelsPerSheet: 29,
    });
    assert.equal(badCountRes.valid, false);
    assert.ok(badCountRes.errors.some((e) => e.includes("labelsPerSheet")));
  });
});

describe("label-sheet-specs: Full Dataset Bounds & JSON Parity", () => {
  it("validates 100% of specs for strict bounds, rows * cols count, zero NaN, and disclaimer", () => {
    assert.ok(LABEL_SHEET_SPECS.length >= 17, `Expected >= 17 specs, got ${LABEL_SHEET_SPECS.length}`);

    const seenIds = new Set();
    for (const spec of LABEL_SHEET_SPECS) {
      assert.equal(seenIds.has(spec.id), false, `Duplicate spec id: ${spec.id}`);
      seenIds.add(spec.id);

      const validation = validateSpecBounds(spec);
      assert.equal(
        validation.valid,
        true,
        `[${spec.id}] Failed validateSpecBounds: ${validation.errors.join("; ")}`,
      );
      assert.equal(validation.computedCellCount, spec.rows * spec.columns);
      assert.equal(spec.labelsPerSheet, spec.rows * spec.columns);
      assert.ok(validation.rightMarginMm >= -1e-4, `[${spec.id}] Negative right margin`);
      assert.ok(validation.bottomMarginMm >= -1e-4, `[${spec.id}] Negative bottom margin`);
      assert.equal(spec.disclaimer, TRADEMARK_DISCLAIMER);

      const boxes = computeCellBoxes(spec);
      assert.equal(boxes.length, spec.rows * spec.columns);
      for (const box of boxes) {
        for (const val of [
          box.xMm,
          box.yMm,
          box.widthMm,
          box.heightMm,
          box.topLeftXPt,
          box.topLeftYPt,
          box.pdfXPt,
          box.pdfYPt,
          box.pdfWidthPt,
          box.pdfHeightPt,
        ]) {
          assert.equal(Number.isFinite(val), true, `[${spec.id}] Found non-finite box value`);
        }
      }
    }
  });

  it("keeps specs/*.json and specs/index.json in exact 1:1 parity with TypeScript exports", () => {
    const manifestPath = path.join(SPECS_DIR, "index.json");
    assert.ok(fs.existsSync(manifestPath), "Missing specs/index.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    assert.equal(manifest.count, LABEL_SHEET_SPECS.length);
    assert.equal(manifest.disclaimer, TRADEMARK_DISCLAIMER);
    assert.deepEqual(manifest.specs, LABEL_SHEET_SPECS);

    for (const spec of LABEL_SHEET_SPECS) {
      const filePath = path.join(SPECS_DIR, `${spec.id}.json`);
      assert.ok(fs.existsSync(filePath), `Missing specs/${spec.id}.json`);
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
      assert.deepEqual(parsed, spec, `specs/${spec.id}.json drifted from TS definition`);
    }

    const jsonFiles = fs
      .readdirSync(SPECS_DIR)
      .filter((f) => f.endsWith(".json") && f !== "index.json");
    assert.equal(
      jsonFiles.length,
      LABEL_SHEET_SPECS.length,
      "Unexpected extra or missing files in specs/",
    );
  });

  it("supports ESM & CJS dual exports and code lookup", () => {
    assert.deepEqual(cjs.listSpecIds(), listSpecIds());
    assert.deepEqual(cjs.SPECS_BY_ID["avery-5160"], SPECS_BY_ID["avery-5160"]);
    assert.equal(getSpec("5160")?.id, "avery-5160");
    assert.equal(getSpec("L7160")?.id, "avery-l7160");
    assert.equal(getSpec("30252")?.id, "dymo-30252");
    assert.equal(getSpec("nonexistent"), undefined);
  });
});
