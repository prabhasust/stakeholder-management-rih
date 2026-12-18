// F-027 T029 (T-AREA-01; FR-003, FS-RPT-01): every figure of every view, for each viewer and filter case, is the answer
// key's figure. No status area is shown and no figure names a person.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BUSINESS_VIEWERS, figuresOfReply, keyFigures, queryOf, shownFigures, startReportsSystem, viewPath, viewsOf,
  type ReportsSystem, type ViewReply,
} from "../helpers/reports-system";
import { packConfig, recordsSeed, reportsKey } from "../support/reports-pack-files";

const personNames = recordsSeed().records.flatMap((item) => {
  const name = (item.mockSeedForm as Record<string, unknown>).fullname;
  return typeof name === "string" ? [name] : [];
});

let countedFigures = 0;
let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

/** The organisations of the key-relationships figures, in the order the reply lists them. */
function organisationOrder(body: ViewReply): string[] {
  const area = body.areas.find((candidate) => candidate.area === "key-relationships")!;
  return [...new Set(area.figures.map((figure) => figure.figureId.split(":")[1]))];
}

describe("T-AREA-01 figures equal the answer key", () => {
  const cases = BUSINESS_VIEWERS.flatMap((viewer) => viewsOf(viewer).map((view) => ({ viewer, view })));

  it.each(cases)("$viewer $view, all filter cases", async ({ viewer, view }) => {
    let figuresChecked = 0;
    for (const filterCase of reportsKey().filterCases) {
      const what = `${viewer} ${view} ${filterCase.filterCaseId}`;
      const expected = keyFigures(view, viewer, filterCase.filterCaseId);
      const reply = await hub.get(viewer, viewPath(view, queryOf(filterCase)));

      expect(reply.status, what).toBe(200);
      expect(figuresOfReply(reply.body), what).toEqual(shownFigures(expected.figures!));
      expect(organisationOrder(reply.body), what).toEqual(expected.keyRelationshipOrder);
      const areas = (reply.body as ViewReply).areas.map((area) => area.area);
      expect(areas, what).toEqual([
        "key-relationships", "current-risks", "engagement-activity", "outstanding-commitments",
        ...(view === "engager" ? [] : ["escalated-risks"]),
      ]);
      for (const name of personNames) expect(reply.text, what).not.toContain(name);
      figuresChecked += Object.keys(expected.figures!).length;
      countedFigures += Object.values(expected.figures!).filter((count) => count > 0).length;
    }
    expect(figuresChecked).toBeGreaterThan(0);
  }, 120_000);

  // With no end date (T074): work that is still to be done is shown, however far ahead it is due or long ago it began.
  const countsOf = async (query: Record<string, string>) => figuresOfReply((await hub.get("V4-EXEC-RES", viewPath("executive", query))).body);
  const commitmentsIn = (figures: Record<string, number>, state: string) => figures[`outstanding-commitments/state:${state}`] ?? 0;
  const risksOf = (figures: Record<string, number>) =>
    Object.fromEntries(Object.entries(figures).filter(([figureId]) => figureId.startsWith("current-risks/") || figureId.startsWith("escalated-risks/")));
  /** A start date after the pack's day T less one month, so almost every risk is older than it. */
  const LATE_START = "2026-11-30";

  it("fr_003 counts open and in-progress commitments due after today when no end date is given", async () => {
    const plain = await countsOf({});
    const toToday = await countsOf({ to: packConfig().calendarAnchorT });

    expect(commitmentsIn(plain, "open")).toBeGreaterThan(commitmentsIn(toToday, "open"));
    expect(commitmentsIn(plain, "in-progress")).toBeGreaterThan(commitmentsIn(toToday, "in-progress"));
  });

  it("fr_004 counts open risks and flagged escalations however old when no end date is given", async () => {
    const plain = await countsOf({});
    const lateStart = await countsOf({ from: LATE_START });

    expect(plain["escalated-risks/escalated"]).toBeGreaterThan(0);
    expect(risksOf(lateStart)).toEqual(risksOf(plain));
  });

  // An engager who is responsible for nothing has only zeros under "Me", so the floor on counted figures is the sweep's.
  it("compared figures that count something", () => {
    expect(countedFigures).toBeGreaterThan(0);
  });
});
