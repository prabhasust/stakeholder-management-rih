// F-027 T029 (T-DRILL-01; FR-007): the rows behind a figure add up to it across the pages, are records the viewer may be
// shown, link only where the hub has a page, and name no person.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  drillRows, figuresOfReply, rowsPath, startReportsSystem, viewPath, widestViewOf, WIDEST_QUERY, BUSINESS_VIEWERS,
  type ReportsSystem,
} from "../helpers/reports-system";
import { rowVerdicts } from "../support/reports-key-records";

const LINKS: Record<string, (id: string) => string | undefined> = {
  interaction: (id) => `/interactions/${id}`,
  risk: (id) => `/risks/${id}`,
  stakeholder: (id) => `/stakeholders/people/${id}`,
  organisation: (id) => `/stakeholders/organisations/${id}`,
  commitment: () => undefined,
};
const verdicts = rowVerdicts();
let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-DRILL-01 drill-through", () => {
  it.each(BUSINESS_VIEWERS)("%s: the pages of each kind of figure add up to the figure", async (viewer) => {
    const view = widestViewOf(viewer);
    const figures = Object.entries(figuresOfReply((await hub.get(viewer, viewPath(view, WIDEST_QUERY))).body))
      .filter(([, count]) => count > 0);
    // Every non-organisation figure, and the three figures of the first organisation.
    const organisation = figures.find(([figure]) => figure.startsWith("key-relationships/"))?.[0].split(":")[1];
    const wanted = figures.filter(([figure]) => !figure.startsWith("key-relationships/") || figure.includes(String(organisation)));
    let rowsChecked = 0;

    for (const [figure, count] of wanted) {
      const { rows } = await drillRows(hub, viewer, view, figure, WIDEST_QUERY);
      expect(rows.length, figure).toBe(count);
      expect(new Set(rows.map((row) => row.id)).size, figure).toBe(count);
      for (const row of rows) {
        expect(verdicts.get(row.id)?.[viewer], `${figure} ${row.id}`).toBe("returned");
        expect(row.link, `${figure} ${row.kind}`).toBe(LINKS[row.kind](row.id));
        if (row.kind === "stakeholder") expect(row.label).toMatch(/^Stakeholder( · .+)?$/);
      }
      rowsChecked += rows.length;
    }
    expect(rowsChecked).toBeGreaterThan(0);
  }, 180_000);

  it("pages in the size asked for, with a cursor to the next", async () => {
    const view = await hub.get("V4-EXEC-RES", viewPath("executive", WIDEST_QUERY));
    const [figure, count] = Object.entries(figuresOfReply(view.body))
      .find(([id, size]) => id.startsWith("outstanding-commitments/") && size > 1)!;

    const first = await hub.get("V4-EXEC-RES", rowsPath("executive", figure, { ...WIDEST_QUERY, pageSize: "1" }));

    expect(first.body.rows).toHaveLength(1);
    expect(first.body.pageSize).toBe(1);
    expect(first.body.nextCursor).toBeDefined();
    const second = await hub.get("V4-EXEC-RES", rowsPath("executive", figure, { ...WIDEST_QUERY, pageSize: "1", cursor: first.body.nextCursor }));
    expect(second.body.rows[0].id).not.toBe(first.body.rows[0].id);
    expect(count).toBeGreaterThan(1);
    // Each call reads the whole seed, which F-031 grew (pack 2.32.0); the default five seconds is too tight, the check is unchanged.
  }, 60_000);

  it.each(["", "nothing", "key-relationships/org:not-an-id:interactions", "current-risks/band:"])("refuses the figure %j with 400", async (figure) => {
    const reply = await hub.get("V4-EXEC-RES", rowsPath("executive", figure));
    expect(reply.status).toBe(400);
  });
});
