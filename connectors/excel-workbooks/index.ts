// CON-07, the Excel workbooks connector: the factory (FR-038, NFR-INT-03; connector specification CON-07).
// Everything is the same code in simulated and sandbox mode; only the address differs (settings.ts refuses live).
import { ExcelWorkbooksConnector } from "./connector";
import { buildWorkbooksSettings, type WorkbooksOptions } from "./settings";

export type { WorkbooksPort } from "./port";
export type { ExcelWorkbooksConnector } from "./connector";

/** Builds the connector, or refuses with an explicit error (live mode, no Australian processing location, http). */
export function createExcelWorkbooksConnector(options: WorkbooksOptions): ExcelWorkbooksConnector {
  return new ExcelWorkbooksConnector(buildWorkbooksSettings(options));
}
