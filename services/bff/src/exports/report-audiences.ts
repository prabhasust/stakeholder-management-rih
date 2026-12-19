// The report audiences setting (DEC-F042-13, FR-009, P7, P16). Each report in the reporting tool has a recorded audience: the scopes
// it covers and the highest sensitivity level it may show. A client's reports are values in the file, not code. The file is checked
// against contracts/report-audiences.schema.json every time it is read, so a person's change takes effect on the next push. A
// missing or invalid file gives "invalid", and the push gateway then refuses every push (fail closed). All values are general class.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";

export const REPORT_AUDIENCES_PATH = "services/bff/src/config/report-audiences.json";
const SCHEMA_PATH = "specs/042-data-warehouse-database-and/contracts/report-audiences.schema.json";

export interface ReportAudienceEntry {
  reportId: string;
  datasetId: string;
  tables: Array<"commitment" | "risk">;
  audience: { scopes: Array<"network" | "retail-facing">; highestSensitivity: "general" | "sensitive" };
}

export type ReportAudiences = { status: "ok"; reports: ReportAudienceEntry[] } | { status: "invalid" };

const ajv = new Ajv2020({ allErrors: false, strict: false });
const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));

/** Reads and checks the setting file. Any problem at all (missing, not JSON, not the schema) is "invalid". */
export function loadReportAudiences(path: string = REPORT_AUDIENCES_PATH): ReportAudiences {
  try {
    const value: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (!validate(value)) return { status: "invalid" };
    return { status: "ok", reports: (value as { reports: ReportAudienceEntry[] }).reports };
  } catch {
    return { status: "invalid" };
  }
}
