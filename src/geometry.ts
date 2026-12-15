import type { ComputedCellBox, LabelSheetSpec, SpecValidationResult } from "./types.js";

/** Exact SI definition of the international inch in millimeters. */
export const IN_TO_MM = 25.4;

/** Exact PostScript / PDF points per inch (1 pt = 1/72 in). */
export const IN_TO_PT = 72;

/** Exact conversion factor from millimeters to PDF PostScript points (72 / 25.4). */
export const MM_TO_PT = IN_TO_PT / IN_TO_MM;

/** Exact conversion factor from PDF PostScript points to millimeters (25.4 / 72). */
export const PT_TO_MM = IN_TO_MM / IN_TO_PT;

const EPSILON_MM = 1e-4;

function assertFiniteNumber(value: number, name: string): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new RangeError(`${name} must be a finite number`);
  }
}

/** Converts millimeters to exact PDF PostScript points (72 pt / 25.4 mm). */
export function mmToPt(mm: number): number {
  assertFiniteNumber(mm, "mm");
  return mm * MM_TO_PT;
}

/** Converts PDF PostScript points to millimeters. */
export function ptToMm(pt: number): number {
  assertFiniteNumber(pt, "pt");
  return pt * PT_TO_MM;
}

/** Converts inches to exact PDF PostScript points (72 pt/in). */
export function inToPt(inches: number): number {
  assertFiniteNumber(inches, "inches");
  return inches * IN_TO_PT;
}

/** Converts inches to exact millimeters (25.4 mm/in). */
export function inToMm(inches: number): number {
  assertFiniteNumber(inches, "inches");
  return inches * IN_TO_MM;
}

/**
 * Computes exact 1:1 physical cell bounding boxes for every label on a sheet or roll,
 * returning both top-left origin coordinates (mm & pt) and PDF bottom-left origin coordinates (pt).
 *
 * Printer calibration offset sign convention:
 * - Positive `offsetXmm` shifts printed ink RIGHT (+X in both top-left and PDF coordinates).
 * - Positive `offsetYmm` shifts printed ink DOWN (+Y in top-left mm/pt; -Y in PDF bottom-left pt).
 */
export function computeCellBoxes(
  spec: LabelSheetSpec,
  offsetXmm = 0,
  offsetYmm = 0,
): ComputedCellBox[] {
  assertFiniteNumber(offsetXmm, "offsetXmm");
  assertFiniteNumber(offsetYmm, "offsetYmm");

  const pageHeightPt = mmToPt(spec.pageHeightMm);
  const pdfWidthPt = mmToPt(spec.labelWidthMm);
  const pdfHeightPt = mmToPt(spec.labelHeightMm);
  const cells: ComputedCellBox[] = [];

  for (let row = 0; row < spec.rows; row++) {
    for (let col = 0; col < spec.columns; col++) {
      const xMm =
        spec.marginLeftMm +
        col * (spec.labelWidthMm + spec.gapHorizontalMm) +
        offsetXmm;
      const yMm =
        spec.marginTopMm +
        row * (spec.labelHeightMm + spec.gapVerticalMm) +
        offsetYmm;

      const topLeftXPt = mmToPt(xMm);
      const topLeftYPt = mmToPt(yMm);
      const pdfXPt = topLeftXPt;
      const pdfYPt = pageHeightPt - mmToPt(yMm + spec.labelHeightMm);

      cells.push({
        index: row * spec.columns + col,
        row,
        col,
        xMm,
        yMm,
        widthMm: spec.labelWidthMm,
        heightMm: spec.labelHeightMm,
        topLeftXPt,
        topLeftYPt,
        pdfXPt,
        pdfYPt,
        pdfWidthPt,
        pdfHeightPt,
      });
    }
  }

  return cells;
}

/**
 * Validates that a LabelSheetSpec has strictly positive physical dimensions,
 * non-negative margins and gutters, exact labelsPerSheet = rows * columns,
 * and every cell strictly within [0, pageWidthMm] x [0, pageHeightMm].
 */
export function validateSpecBounds(spec: LabelSheetSpec): SpecValidationResult {
  const errors: string[] = [];

  const positiveFields: Array<[keyof LabelSheetSpec, number]> = [
    ["pageWidthMm", spec.pageWidthMm],
    ["pageHeightMm", spec.pageHeightMm],
    ["labelWidthMm", spec.labelWidthMm],
    ["labelHeightMm", spec.labelHeightMm],
  ];

  for (const [key, val] of positiveFields) {
    if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) {
      errors.push(`${String(key)} must be a finite positive number (got ${String(val)})`);
    }
  }

  const nonNegativeFields: Array<[keyof LabelSheetSpec, number]> = [
    ["marginLeftMm", spec.marginLeftMm],
    ["marginTopMm", spec.marginTopMm],
    ["gapHorizontalMm", spec.gapHorizontalMm],
    ["gapVerticalMm", spec.gapVerticalMm],
    ["cornerRadiusMm", spec.cornerRadiusMm],
  ];

  for (const [key, val] of nonNegativeFields) {
    if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
      errors.push(`${String(key)} must be a finite non-negative number (got ${String(val)})`);
    }
  }

  if (!Number.isInteger(spec.columns) || spec.columns < 1) {
    errors.push(`columns must be a positive integer (got ${String(spec.columns)})`);
  }
  if (!Number.isInteger(spec.rows) || spec.rows < 1) {
    errors.push(`rows must be a positive integer (got ${String(spec.rows)})`);
  }

  const expectedCount =
    Number.isInteger(spec.columns) && Number.isInteger(spec.rows)
      ? spec.columns * spec.rows
      : 0;

  if (spec.labelsPerSheet !== expectedCount) {
    errors.push(
      `labelsPerSheet (${spec.labelsPerSheet}) must equal columns * rows (${expectedCount})`,
    );
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      computedCellCount: 0,
      rightMarginMm: Number.NaN,
      bottomMarginMm: Number.NaN,
    };
  }

  const cells = computeCellBoxes(spec, 0, 0);
  const gridWidthMm =
    spec.marginLeftMm +
    spec.columns * spec.labelWidthMm +
    (spec.columns - 1) * spec.gapHorizontalMm;
  const gridHeightMm =
    spec.marginTopMm +
    spec.rows * spec.labelHeightMm +
    (spec.rows - 1) * spec.gapVerticalMm;

  const rightMarginMm = spec.pageWidthMm - gridWidthMm;
  const bottomMarginMm = spec.pageHeightMm - gridHeightMm;

  for (const cell of cells) {
    if (
      !Number.isFinite(cell.xMm) ||
      !Number.isFinite(cell.yMm) ||
      !Number.isFinite(cell.pdfXPt) ||
      !Number.isFinite(cell.pdfYPt)
    ) {
      errors.push(`Cell ${cell.index} has non-finite coordinates`);
      continue;
    }
    if (cell.xMm < -EPSILON_MM) {
      errors.push(`Cell ${cell.index} left edge (${cell.xMm.toFixed(4)} mm) < 0`);
    }
    if (cell.yMm < -EPSILON_MM) {
      errors.push(`Cell ${cell.index} top edge (${cell.yMm.toFixed(4)} mm) < 0`);
    }
    if (cell.xMm + cell.widthMm > spec.pageWidthMm + EPSILON_MM) {
      errors.push(
        `Cell ${cell.index} right edge (${(cell.xMm + cell.widthMm).toFixed(4)} mm) exceeds pageWidthMm (${spec.pageWidthMm})`,
      );
    }
    if (cell.yMm + cell.heightMm > spec.pageHeightMm + EPSILON_MM) {
      errors.push(
        `Cell ${cell.index} bottom edge (${(cell.yMm + cell.heightMm).toFixed(4)} mm) exceeds pageHeightMm (${spec.pageHeightMm})`,
      );
    }
    if (cell.pdfYPt < -EPSILON_MM) {
      errors.push(`Cell ${cell.index} PDF bottom Y (${cell.pdfYPt.toFixed(4)} pt) < 0`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    computedCellCount: cells.length,
    rightMarginMm,
    bottomMarginMm,
  };
}
