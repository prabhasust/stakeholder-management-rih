// Alert rule `mass_export` (FR-013, NFR-SEC-D05): an export of more rows than the threshold in the settings.
import type { SecurityEvent } from "../../../packages/security-domain/src/ports";
import { detailValue } from "./event-detail";

/** True when the event is an export whose `rows` is above `thresholdRows`; exactly the threshold does not alert. */
export function isMassExport(event: SecurityEvent, thresholdRows: number): boolean {
  if (event.type !== "record.export") return false;
  const rows = detailValue(event.detail, "rows");
  return rows !== undefined && /^\d+$/.test(rows) && Number(rows) > thresholdRows;
}
