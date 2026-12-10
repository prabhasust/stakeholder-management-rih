// F-027: the two report settings a client may change in the hub (data-model section 11; constitution P16). A setting
// that is missing or out of range gives the default.
import type { RegisterReader } from "../register/register-reads";

export const DEFAULT_PERIOD_MONTHS = 12;
const DEFAULT_DRILL_PAGE_SIZE = 25;
// A period is at most 36 months: 35 whole months and the current one.
const MOST_PERIOD_MONTHS = 35;
// The contract's maximum of `pageSize`.
export const MOST_PAGE_SIZE = 100;

async function wholeSetting(reader: RegisterReader, key: string, fallback: number, most: number): Promise<number> {
  const text = await reader.settingText(key);
  const value = text !== undefined && /^\d{1,3}$/.test(text) ? Number(text) : NaN;
  return value >= 1 && value <= most ? value : fallback;
}

/** The whole months before the current one that the default period reaches back. */
export const readPeriodMonths = (reader: RegisterReader) =>
  wholeSetting(reader, "reports.periodMonths", DEFAULT_PERIOD_MONTHS, MOST_PERIOD_MONTHS);

/** The rows of one drill-through page when the request names no size. */
export const readDrillPageSize = (reader: RegisterReader) =>
  wholeSetting(reader, "reports.drillPageSize", DEFAULT_DRILL_PAGE_SIZE, MOST_PAGE_SIZE);
