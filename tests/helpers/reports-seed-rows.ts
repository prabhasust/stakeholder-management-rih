// F-027 (T-MCK-03): the rows a fixed viewer should get from the reports mock, read from the seed and the answer key.
// The key says who gets each row; the date re-basing here is written apart from the mock's (SYN-TIM-01).
import { ordinaryRows, reportsKey, reportsSeed, tableOf } from "../support/reports-pack-files";

const MILLISECONDS_PER_MINUTE = 60_000;
const DATE_TIME_KEYS = /\[(occurredOn|escalatedOn)\]$/;
const DATE_ONLY_KEYS = /\[(dueDate|raisedOn)\]$/;

type Row = Record<string, unknown>;

/** The seed's minutes-from-T values as the dates a run that started on `runDay` serves. */
function rebased(row: Row, runDay: Date): Row {
  const day = Date.UTC(runDay.getUTCFullYear(), runDay.getUTCMonth(), runDay.getUTCDate());
  return Object.fromEntries(Object.entries(row).map(([key, value]) => {
    if (typeof value !== "number" || !(DATE_TIME_KEYS.test(key) || DATE_ONLY_KEYS.test(key))) return [key, value];
    const instant = new Date(day + value * MILLISECONDS_PER_MINUTE).toISOString();
    return [key, DATE_ONLY_KEYS.test(key) ? instant.slice(0, 10) : instant];
  }));
}

/** One text per row, in a fixed order, so two lists compare whatever order they came in. */
export const asSortedText = (rows: readonly Row[]): string[] =>
  rows.map((row) => JSON.stringify(Object.keys(row).sort().map((key) => [key, row[key]]))).sort();

/** The rows of one table the answer key says this viewer gets (viewer as in the key, such as `V1-NET-ENG-GEN`). */
export function keyedRows(viewerKey: string, table: string, runDay: Date): Row[] {
  const returned = new Set(reportsKey().items
    .filter((item) => item.connectorTests.some((test) => test.testId === "T-MCK-03" && test.expectedByViewer[viewerKey] === "returned"))
    .map((item) => item.seedItemId));
  return ordinaryRows(reportsSeed())
    .filter((row) => tableOf(row) === table && returned.has(row.itemId))
    .map((row) => rebased(row.realInterfaceForm as Row, runDay));
}
