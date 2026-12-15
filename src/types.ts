export type PaperStandard = "US_LETTER" | "ISO_A4" | "THERMAL_ROLL";
export type LabelShape = "rect" | "round";
export type SpecCategory =
  | "address"
  | "shipping"
  | "return-micro"
  | "product"
  | "thermal"
  | "fnsku"
  | "ghs";

export interface LabelSheetSpec {
  /** Stable kebab-case identifier (matches specs/<id>.json) */
  id: string;
  /** Human-readable specification title */
  name: string;
  /** Independent compatibility note (non-affiliated) */
  compatibilityLabel: string;
  /** Commonly referenced cross-compatible stock codes */
  compatibleCodes: readonly string[];
  /** Optional canonical geometry parent when this spec is a functional alias */
  aliasOf?: string;
  category: SpecCategory;
  paperStandard: PaperStandard;
  shape: LabelShape;
  /** Physical page / roll-label dimensions in millimeters */
  pageWidthMm: number;
  pageHeightMm: number;
  /** Physical single-label printable box dimensions in millimeters */
  labelWidthMm: number;
  labelHeightMm: number;
  /** Left margin from physical page left edge to column 0 left edge (mm) */
  marginLeftMm: number;
  /** Top margin from physical page top edge to row 0 top edge (mm) */
  marginTopMm: number;
  /** Horizontal gap between adjacent columns (mm) */
  gapHorizontalMm: number;
  /** Vertical gap between adjacent rows (mm) */
  gapVerticalMm: number;
  columns: number;
  rows: number;
  labelsPerSheet: number;
  cornerRadiusMm: number;
  /** Pre-computed PostScript point equivalents (72 pt/in) */
  pageWidthPt: number;
  pageHeightPt: number;
  labelWidthPt: number;
  labelHeightPt: number;
  /** Concise physical engineering notes */
  notes: string;
  /** Trademark & affiliation disclaimer */
  disclaimer: string;
}

export interface ComputedCellBox {
  /** Zero-based row-major cell index (0 .. rows*columns - 1) */
  index: number;
  /** Zero-based row index (0 .. rows - 1) */
  row: number;
  /** Zero-based column index (0 .. columns - 1) */
  col: number;
  /** Top-left origin X in millimeters (SVG / screen / print top-left convention) */
  xMm: number;
  /** Top-left origin Y in millimeters (SVG / screen / print top-left convention) */
  yMm: number;
  widthMm: number;
  heightMm: number;
  /** Top-left origin X in PostScript points (72 pt/in) */
  topLeftXPt: number;
  /** Top-left origin Y in PostScript points (72 pt/in) */
  topLeftYPt: number;
  /** PDF bottom-left origin X in PostScript points (pdf-lib / PDFKit / ReportLab) */
  pdfXPt: number;
  /** PDF bottom-left origin Y in PostScript points (bottom edge of cell from page bottom) */
  pdfYPt: number;
  pdfWidthPt: number;
  pdfHeightPt: number;
}

export interface SpecValidationResult {
  valid: boolean;
  errors: string[];
  computedCellCount: number;
  rightMarginMm: number;
  bottomMarginMm: number;
}
