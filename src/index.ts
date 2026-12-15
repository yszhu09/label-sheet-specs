export type {
  ComputedCellBox,
  LabelShape,
  LabelSheetSpec,
  PaperStandard,
  SpecCategory,
  SpecValidationResult,
} from "./types.js";

export {
  IN_TO_MM,
  IN_TO_PT,
  MM_TO_PT,
  PT_TO_MM,
  computeCellBoxes,
  inToMm,
  inToPt,
  mmToPt,
  ptToMm,
  validateSpecBounds,
} from "./geometry.js";

export {
  LABEL_SHEET_SPECS,
  SPECS_BY_ID,
  TRADEMARK_DISCLAIMER,
  getSpec,
  listSpecIds,
} from "./specs.js";
