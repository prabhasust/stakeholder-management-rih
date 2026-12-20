// F-027 FR-022: the counts behind a personal view's chart. They are worked out in the browser from the rows the list
// door returns to this user, so the chart can never count a record the list does not show.

/** Above this many rows there is no chart (contracts/dashboards-ui.md section 5). */
export const MOST_CHART_ROWS = 1000;
// The list door pages by 100, so 1,000 rows are 10 pages. A store that keeps offering another page stops here.
const MOST_PAGES = 50;
const NO_VALUE_WORDS = "Not set";

export interface ChartRow {
  id: string;
  /** The words of the charted column, as the list shows them. */
  value: string;
}

export interface ChartRowPage {
  rows: readonly ChartRow[];
  nextCursor?: string;
}

export interface ChartBar {
  value: string;
  count: number;
}

export type ChartCounts = { tooMany: true } | { tooMany: false; total: number; bars: ChartBar[] };

/** Reads every page of the list and counts its rows by value, largest first. Each record counts once. */
export async function countRows(readPage: (cursor?: string) => Promise<ChartRowPage>): Promise<ChartCounts> {
  const valueById = new Map<string, string>();
  let cursor: string | undefined;
  for (let page = 0; page < MOST_PAGES; page += 1) {
    const { rows, nextCursor } = await readPage(cursor);
    for (const row of rows) valueById.set(row.id, row.value === "" ? NO_VALUE_WORDS : row.value);
    if (valueById.size > MOST_CHART_ROWS) return { tooMany: true };
    if (nextCursor === undefined) return countsOf(valueById);
    cursor = nextCursor;
  }
  return { tooMany: true };
}

function countsOf(valueById: ReadonlyMap<string, string>): ChartCounts {
  const counts = new Map<string, number>();
  for (const value of valueById.values()) counts.set(value, (counts.get(value) ?? 0) + 1);
  const bars = Array.from(counts, ([value, count]) => ({ value, count }))
    .sort((first, second) => second.count - first.count || first.value.localeCompare(second.value));
  return { tooMany: false, total: valueById.size, bars };
}
