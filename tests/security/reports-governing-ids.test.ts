// F-027 T025 (T-RF-04; data-model section 4.3, the governing-id table): a report row is kept only while every record
// it names may still be seen by the viewer. One case for each of the eight tables, each with a row that stays.
import { describe, expect, it } from "vitest";
import type { ReportRow, ReportTable } from "../../connectors/reports/mapping";
import type { UserAccess } from "../../packages/access-model";
import { emptyLiveRecords, keptRows, type LiveRecords, type RecordKind } from "../../services/bff/src/reports/row-check";
import { emptyTables } from "../../services/bff/src/reports/report-types";

const viewer: UserAccess = {
  hubUserId: "viewer", roles: ["executive"], scopes: ["network"], clearance: { network: "sensitive" },
  holdsColumnProfile: false, hubWideClearance: "sensitive", hiddenFields: [],
};

const columns = { scope: "network", sensitivity: "general", recordState: "active", dataClass: "general" };
const row = (fields: ReportRow): ReportRow => ({ ...columns, ...fields });

/** Every record named here is visible, except the ones listed as hidden (not returned by the store). */
function liveExcept(hidden: Array<[RecordKind, string]>): LiveRecords {
  const live = emptyLiveRecords();
  const ids: Record<RecordKind, string[]> = {
    organisation: ["o1", "o2"], person: ["p1", "p2"], interaction: ["i1", "i2"], commitment: ["c1", "c2", "shared"], risk: ["r1", "r2"],
  };
  for (const kind of Object.keys(ids) as RecordKind[]) {
    for (const id of ids[kind]) {
      if (hidden.some(([hiddenKind, hiddenId]) => hiddenKind === kind && hiddenId === id)) continue;
      live[kind].set(id, { scope: "network", sensitivity: "general", state: "active", interactionStatus: "confirmed" });
    }
  }
  return live;
}

/** Runs the check over one table's rows and says which rows stayed and how many were dropped. */
function check(table: ReportTable, rows: ReportRow[], hidden: Array<[RecordKind, string]>) {
  let dropped = 0;
  const kept = keptRows(viewer, { ...emptyTables(), [table]: rows }, liveExcept(hidden), () => { dropped += 1; });
  return { kept: kept[table], dropped };
}

const singleRecordTables: Array<[ReportTable, string, RecordKind]> = [
  ["Organisations", "organisationId", "organisation"],
  ["Stakeholders", "stakeholderId", "person"],
  ["Interactions", "interactionId", "interaction"],
  ["Commitments", "commitmentId", "commitment"],
  ["Risks", "riskId", "risk"],
];
const idOf: Record<RecordKind, [string, string]> = {
  organisation: ["o1", "o2"], person: ["p1", "p2"], interaction: ["i1", "i2"], commitment: ["c1", "c2"], risk: ["r1", "r2"],
};

describe("T-RF-04 a record hidden after the refresh takes its report row with it", () => {
  it.each(singleRecordTables)("%s: the hidden record's row goes and the control row stays", (table, column, kind) => {
    const [hiddenId, controlId] = idOf[kind];
    const extra: ReportRow = table === "Interactions" ? { status: "confirmed", removal: null } : {};
    const rows = [row({ [column]: hiddenId, ...extra }), row({ [column]: controlId, ...extra })];

    const result = check(table, rows, [[kind, hiddenId]]);

    expect(result.kept.map((kept) => kept[column])).toEqual([controlId]);
    expect(result.dropped).toBe(1);
  });

  const linkRows = [
    row({ interactionId: "i1", stakeholderId: "p1", roleId: null }),
    row({ interactionId: "i2", stakeholderId: "p2", roleId: null }),
  ];

  it.each<[string, RecordKind, string]>([["interaction", "interaction", "i1"], ["stakeholder", "person", "p1"]])(
    "InteractionLinks: a hidden %s takes the link row", (_name, kind, id) => {
      const result = check("InteractionLinks", linkRows, [[kind, id]]);
      expect(result.kept.map((kept) => kept.interactionId)).toEqual(["i2"]);
      expect(result.dropped).toBe(1);
    });

  it("InteractionTopics: a hidden interaction takes the topic row", () => {
    const result = check("InteractionTopics", [row({ interactionId: "i1", topicId: "t1" }), row({ interactionId: "i2", topicId: "t1" })], [["interaction", "i1"]]);
    expect(result.kept.map((kept) => kept.interactionId)).toEqual(["i2"]);
  });

  const control = row({ artefactId: "c2", artefactKind: "commitment", stakeholderId: "p2", interactionId: "i2" });

  it.each<[string, RecordKind, string]>([
    ["artefact", "commitment", "c1"], ["stakeholder", "person", "p1"], ["interaction", "interaction", "i1"],
  ])("ArtefactLinks: a hidden %s takes the link row", (_name, kind, id) => {
    const linked = row({ artefactId: "c1", artefactKind: "commitment", stakeholderId: "p1", interactionId: "i1" });
    const result = check("ArtefactLinks", [linked, control], [[kind, id]]);
    expect(result.kept.map((kept) => kept.artefactId)).toEqual(["c2"]);
    expect(result.dropped).toBe(1);
  });

  it("ArtefactLinks: a risk link is judged against the risks, not a visible commitment with the same id", () => {
    // "shared" is a visible commitment and not a visible risk.
    const riskLink = row({ artefactId: "shared", artefactKind: "risk", stakeholderId: null, interactionId: null });
    const result = check("ArtefactLinks", [riskLink, control], []);
    expect(result.kept.map((kept) => kept.artefactId)).toEqual(["c2"]);
    expect(result.dropped).toBe(1);
  });
});
