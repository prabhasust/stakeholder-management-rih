// F-027 T053 (T-PV-04, counting part; FR-022): the personal-view chart counts the list's rows in the browser. Each row
// counts once, the total is the list's row count, and more than 1,000 rows gives no chart.
import { describe, expect, it, vi } from "vitest";
import { countRows, MOST_CHART_ROWS, type ChartRow, type ChartRowPage } from "../../apps/web/src/shared/records/personal-views/chart-counts";

const rows = (count: number, value: string, from = 0): ChartRow[] =>
  Array.from({ length: count }, (_unused, index) => ({ id: `row-${from + index}`, value }));

/** A reader over fixed pages; the cursor is the number of the next page. */
const readerOf = (...pages: ChartRow[][]) => vi.fn(async (cursor?: string): Promise<ChartRowPage> => {
  const at = Number(cursor ?? 0);
  return { rows: pages[at], nextCursor: at + 1 < pages.length ? String(at + 1) : undefined };
});

describe("T-PV-04 chart counts", () => {
  it("fr_022 counts every row of every page, largest value first, then by name", async () => {
    const read = readerOf([...rows(2, "Left"), ...rows(1, "Moved", 10)], [...rows(3, "Active", 20), ...rows(1, "Moved", 30)]);
    expect(await countRows(read)).toEqual({
      tooMany: false, total: 7,
      bars: [{ value: "Active", count: 3 }, { value: "Left", count: 2 }, { value: "Moved", count: 2 }],
    });
  });

  it("fr_022 counts a row sent twice once, and says an empty value in words", async () => {
    const twice = rows(1, "");
    expect(await countRows(readerOf([...twice, ...twice]))).toEqual({ tooMany: false, total: 1, bars: [{ value: "Not set", count: 1 }] });
  });

  it("fr_022 gives no rows as no bars", async () => {
    expect(await countRows(readerOf([]))).toEqual({ tooMany: false, total: 0, bars: [] });
  });

  it("fr_022 charts exactly 1,000 rows and refuses one more, without reading on", async () => {
    expect(MOST_CHART_ROWS).toBe(1000);
    expect(await countRows(readerOf(rows(MOST_CHART_ROWS, "Active")))).toMatchObject({ tooMany: false, total: 1000 });
    const read = readerOf(rows(MOST_CHART_ROWS, "Active"), rows(1, "Active", MOST_CHART_ROWS), rows(1, "Active", 2000));
    expect(await countRows(read)).toEqual({ tooMany: true });
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("fr_022 stops reading a store that keeps offering another page of the same rows", async () => {
    const read = vi.fn(async (): Promise<ChartRowPage> => ({ rows: rows(1, "Active"), nextCursor: "again" }));
    expect(await countRows(read)).toEqual({ tooMany: true });
    expect(read.mock.calls.length).toBeLessThanOrEqual(50);
  });
});
