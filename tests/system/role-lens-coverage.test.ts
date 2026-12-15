// T026 (TS-14; FR-005, FS-POS-08, SC-005; contracts/role-lens-ui.md section 8; ADR-F015-06): every list the hub serves carries the lens.
// Contract part: every served read door declares `x-srih-role-lens` with one of the four values, and a door that says `required`
// takes the lens (`internalRole` and `externalRole`, or `lens` in a body). The doors that are not lists and the surfaces left out
// by name are named here with their reasons, so a new list cannot arrive without a decision.
// Screen part: tests/e2e/role-lens-coverage.spec.ts (a browser spec: every route of scripts/list-routes.ts is opened on the started
// system, and a page that calls a `required` door must show the lens). ASSUMPTION: it is a browser spec, not a jsdom render of every
// route, because the routes need the whole signed-in shell and the started system's own answers.
// Self-test (SC-005): a fixture contract whose list door has no marker fails and names the door; one with a bad value, a
// `required` door that takes no lens, and a `served-by` that names nothing each fail; a correct fixture passes.
import { describe, expect, it } from "vitest";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { markerProblems, readDoorsOf, type ReadDoor } from "../helpers/role-lens-coverage";

/** The surfaces that show no lens, each with the reason (OI-F015-02, research R-04, P-07). Read by the screen part too. */
export const LENS_EXCLUDED_SURFACES: ReadonlyArray<{ surface: string; reason: string }> = [
  { surface: "Home and its cards", reason: "Home's Recent interactions and Upcoming engagement cards (F-051, filled by F-016) read one page of 25 interactions through listRecords with no lens; a card is a glance, not a list to filter. A person must confirm this exclusion (OI-F015-02); the browser spec lists '/' as exempt for the same reason." },
  { surface: "Interactions page", reason: "A page of links to the interaction lists and the form, not a list of records." },
  { surface: "Stakeholder list and its panel", reason: "Stakeholders are people and organisations, not one of the six record types (FR-004)." },
  { surface: "Interaction page people table", reason: "The people on one interaction, not a list of records." },
  { surface: "Form pick lists (PeopleGrid people search, OwnerPicker, TopicChooser, SourceChooser)", reason: "A pick list inside a form chooses a value; it is not a list of the six record types (P-07)." },
  { surface: "Ask sources list (apps/web/src/features/ask/components/SourcesList.tsx)", reason: "The sources of one answer, whose access the assistant already applies (P-07)." },
];

/**
 * OPEN DECISION for a person (FR-005, SC-005): list doors of the six record types that other features built and merged before
 * this check, and that do not take the lens. F-015's spec says such lists "carry the lens with their features"; they are named
 * here, not marked, so the gap is visible, the check still fails for any NEW unmarked door, and it fails when a door below is
 * marked (the entry must then go). Changing these doors changes public APIs of F-021, F-023, F-024, F-026, F-027, F-018: each
 * needs its owner's change request and a G3 decision, which this feature cannot make alone.
 */
export const LENS_PENDING_DOORS: ReadonlyMap<string, string> = new Map([
  ["listRisks", "F-023 risk register list"],
  ["getRiskMatrix", "F-023 risk matrix (counts of risks)"],
  ["listEscalatedRisks", "F-023 escalated risks list"],
  ["listCommitments", "F-021 commitments list"],
  ["getCommitmentBoard", "F-021 commitments board"],
  ["listRemovedCommitments", "F-021 removed commitments list"],
  ["listRecordDocuments", "F-024 documents of one record"],
  ["listInteractionDocuments", "F-018 documents of one interaction"],
  ["listAccountabilityItems", "F-026 accountability list"],
  ["getAccountabilityBoard", "F-026 accountability board"],
  ["getDashboardView", "F-027 dashboard view (counts of the six types)"],
  ["listFigureRows", "F-027 rows behind a dashboard figure"],
  ["exportDashboardView", "F-027 export of a dashboard view"],
  // F-031 (T021): the Data quality lists show people, organisations, issues and positions; the lens is not in its plan or contract.
  ["listDataQualityItems", "F-031 data quality lists (stewarded records, issues and positions among them)"],
]);

const SERVED = SERVED_CONTRACTS.map((contract) => contract.path);

describe("TS-14 every served read door carries the lens marker (FR-005)", () => {
  it("fr_005 the served contracts have read doors to check, and every one is marked and keeps its marker's promise", () => {
    const doors = readDoorsOf(SERVED);
    // A check over nothing proves nothing: the served contracts hold well over a hundred read doors.
    expect(doors.length).toBeGreaterThan(100);
    expect(markerProblems(doors, LENS_PENDING_DOORS)).toEqual([]);
  });

  it("fr_005 the pending list is the whole of what is not yet covered: every entry names the feature that owns the door", () => {
    expect(LENS_PENDING_DOORS.size).toBe(14);
    for (const [id, owner] of LENS_PENDING_DOORS) expect(owner, id).toMatch(/^F-0\d\d /);
  });

  it("fr_005 the doors that take the lens are the six-type list doors the plan names", () => {
    const required = readDoorsOf(SERVED).filter((door) => door.marker === "required").map((door) => door.operationId).sort();
    expect(required).toEqual(expect.arrayContaining(["getTimeline", "listLinkedRecords", "listRecords", "listRemovedInteractions", "searchRecords"]));
  });

  it("fr_005 every excluded surface has a reason", () => {
    expect(LENS_EXCLUDED_SURFACES.length).toBeGreaterThanOrEqual(6);
    for (const excluded of LENS_EXCLUDED_SURFACES) expect(excluded.reason.length, excluded.surface).toBeGreaterThan(20);
  });
});

describe("TS-14 the check catches what it should (SC-005)", () => {
  const door = (extra: Partial<ReadDoor>): ReadDoor => ({
    contract: "fixture.yaml", operationId: "listThings", method: "GET", path: "/things", marker: "required", reason: undefined,
    queryNames: ["internalRole", "externalRole"], bodyNames: [], ...extra,
  });

  it("fr_005 a list door with no marker fails and is named", () => {
    expect(markerProblems([door({ marker: undefined })])).toEqual(["listThings (GET /things): no x-srih-role-lens"]);
  });

  it("fr_005 a marker that is none of the four values fails", () => {
    expect(markerProblems([door({ marker: "maybe" })])[0]).toContain('"maybe"');
  });

  it("fr_005 not-a-list with no reason fails; with a reason it passes", () => {
    expect(markerProblems([door({ marker: "not-a-list" })])[0]).toContain("needs x-srih-role-lens-reason");
    expect(markerProblems([door({ marker: "not-a-list", reason: "one record" })])).toEqual([]);
  });

  it("fr_005 a required door that takes no lens fails; a body lens or both query names pass", () => {
    expect(markerProblems([door({ queryNames: ["internalRole"] })])[0]).toContain("takes neither");
    expect(markerProblems([door({ queryNames: [], bodyNames: ["lens"], method: "POST" })])).toEqual([]);
    expect(markerProblems([door({})])).toEqual([]);
  });

  it("fr_005 a pending door must have no marker and must exist, so the pending list cannot go stale", () => {
    const pending = new Map([["listThings", "F-099 things list"], ["gone", "F-099 gone"]]);
    expect(markerProblems([door({ marker: undefined })], pending)).toEqual(["gone: named as pending but is no read door of the served contracts"]);
    expect(markerProblems([door({})], new Map([["listThings", "F-099 things list"]]))[0]).toContain("take it off the pending list");
    expect(markerProblems([door({ marker: undefined, operationId: "other" })], new Map())).toEqual(["other (GET /things): no x-srih-role-lens"]);
  });

  it("fr_005 served-by must name a read door that is required", () => {
    const record = door({ operationId: "getThing", marker: "served-by:listThings", queryNames: [] });
    expect(markerProblems([record])[0]).toContain("which is no read door");
    expect(markerProblems([record, door({ marker: "no-six-type-records", queryNames: [] })])[0]).toContain("which is not required");
    expect(markerProblems([record, door({})])).toEqual([]);
  });
});
