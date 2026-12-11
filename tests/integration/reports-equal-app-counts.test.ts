// F-027 T029 (T-AREA-03; FR-010, FS-PRI-03): a figure equals the number of general and sensitive records the app's own
// list doors give the same viewer, and where the viewer may open restricted records the app counts exactly those more.
// The list doors filter by status only, so the test applies the period and organisation filters itself, taking what a
// door's rows do not carry (links, owners' organisations) from the records seed.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ViewerKey } from "../../data/synthetic/reports-answer-key";
import {
  BUSINESS_VIEWERS, caseQuery, figuresOfReply, startReportsSystem, viewPath, widestViewOf, type Query, type ReportsSystem,
} from "../helpers/reports-system";
import { seededReportRecords } from "../support/reports-key-records";
import { packConfig, recordsSeed } from "../support/reports-pack-files";

const seeded = seededReportRecords();
const links = recordsSeed().records.map((item) => item.mockSeedForm as Record<string, unknown>)
  .filter((form) => form["@srih.entitySet"] === "srih_links");
const anchor = packConfig().calendarAnchorT;
const rows = [...seeded.values()];
const dateOffsets = new Map(recordsSeed().records.map((item) => [item.itemId, item.dateOffset ?? 0]));

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

const canberraDay = (instant: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(new Date(instant));
const dayFromAnchor = (offset: number) => new Date(Date.parse(`${anchor}T00:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10);

interface DoorRow { id: string; sensitivity: string; fields: Record<string, string | null> }

/** Every page of one list door. */
async function listed(viewer: ViewerKey, path: string, key: "records" | "rows" | "cards"): Promise<DoorRow[]> {
  const found: DoorRow[] = [];
  let cursor: string | undefined;
  do {
    const reply = await hub.get(viewer, `${path}${cursor ? `&cursor=${cursor}` : ""}`);
    expect(reply.status, path).toBe(200);
    found.push(...(reply.body[key] as DoorRow[]));
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined);
  return found;
}

/** What the app's own doors give one viewer. */
async function appRecords(viewer: ViewerKey) {
  const interactions = await listed(viewer, "/api/v1/records/interaction?fields=status,occurredAt&pageSize=100", "records");
  return {
    interactions: interactions.filter((row) => row.fields.status === "confirmed"),
    commitments: await listed(viewer, "/api/v1/records/commitment?fields=status,dueDate&pageSize=100", "records"),
    risks: await listed(viewer, "/api/v1/risks?status=all&pageSize=100", "rows"),
    people: new Set((await listed(viewer, "/api/v1/register/stakeholders?pageSize=100", "cards")).map((card) => card.id)),
  };
}

interface Counts { interactions: number; commitments: number; risks: number }

/** The app's records that match one filter case, split into those a report counts and the restricted ones. */
function matching(app: Awaited<ReturnType<typeof appRecords>>, query: Query) {
  const from = query.from ?? `${Number(anchor.slice(0, 4)) - 1}-${anchor.slice(5, 7)}-01`;
  const to = query.to ?? anchor;
  // With no `to` date a commitment due later and an open risk of any age count too (FR-003, FR-004).
  const noEndDate = query.to === undefined;
  const inPeriod = (day: string) => day >= from && day <= to;
  const peopleOf = (artefactId: string) => links.filter((link) => link._srih_artefact_value === artefactId)
    .map((link) => String(link._srih_person_value)).filter((person) => app.people.has(person));
  const ofOrganisation = (artefactId: string) => query.organisation === undefined
    || peopleOf(artefactId).some((person) => seeded.get(person)?.form._parentcustomerid_value === query.organisation);
  const visibleSources = new Set(app.interactions.map((row) => row.id));
  const sourceOf = (id: string) => String(seeded.get(id)?.form._srih_sourceinteraction_value ?? "");

  const interactions = app.interactions.filter((row) => inPeriod(canberraDay(row.fields.occurredAt!)) && ofOrganisation(row.id));
  const commitments = app.commitments.filter((row) => {
    const due = row.fields.dueDate;
    const day = due?.slice(0, 10);
    if (row.fields.status === "done" || (day !== undefined && (day < from || (!noEndDate && day > to)))) return false;
    return query.organisation === undefined || (visibleSources.has(sourceOf(row.id)) && ofOrganisation(sourceOf(row.id)));
  });
  const risks = app.risks.filter((row) => {
    const record = seeded.get(row.id)!;
    return record.form.srih_status === "open" && (noEndDate || inPeriod(dayFromAnchor(dateOffsets.get(record.itemId)!)))
      && ofOrganisation(row.id);
  });

  const split = (wanted: boolean): Counts => {
    const count = (found: Array<{ id: string }>) => found.filter((row) => (seeded.get(row.id)!.sensitivity === "restricted") === wanted).length;
    return { interactions: count(interactions), commitments: count(commitments), risks: count(risks) };
  };
  return { reportable: split(false), restricted: split(true) };
}

function reportCounts(figures: Record<string, number>): Counts {
  const sum = (prefix: string) => Object.entries(figures).filter(([id]) => id.startsWith(prefix)).reduce((total, [, count]) => total + count, 0);
  return { interactions: sum("engagement-activity/"), commitments: sum("outstanding-commitments/"), risks: sum("current-risks/") };
}

describe("T-AREA-03 report figures equal the app's own counts", () => {
  it.each(BUSINESS_VIEWERS)("%s, for FC-00, FC-ORG and FC-DATE", async (viewer) => {
    const app = await appRecords(viewer);
    const view = widestViewOf(viewer);
    expect(rows.length).toBeGreaterThan(0);
    let counted = 0;
    let restrictedSeen = 0;

    for (const filterCaseId of ["FC-00", "FC-ORG", "FC-DATE"]) {
      const query = { ...caseQuery(filterCaseId), owner: "any" };
      const reply = await hub.get(viewer, viewPath(view, query));
      const { reportable, restricted } = matching(app, query);

      expect(reportCounts(figuresOfReply(reply.body)), filterCaseId).toEqual(reportable);
      counted += reportable.interactions + reportable.commitments + reportable.risks;
      restrictedSeen += restricted.interactions + restricted.commitments + restricted.risks;
    }
    expect(counted).toBeGreaterThan(0);
    // Only a viewer cleared to restricted gets restricted records from the app's doors.
    if (["V2-NET-ENG-RES", "V4-EXEC-RES", "V6-SEL-RES"].includes(viewer)) expect(restrictedSeen).toBeGreaterThan(0);
    else expect(restrictedSeen).toBe(0);
  }, 120_000);
});
