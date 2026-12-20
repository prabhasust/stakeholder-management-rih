// T044 (F-039 FR-004, FR-006, FR-013, FR-020, FR-034): CON-20's reply filter, a pure function (PAR-01 to PAR-06), the closed
// list of four actions, and the error category table. Synthetic values only.
import { describe, expect, it } from "vitest";
import { categoryOfStatus, statusOfCategory } from "../../connectors/power-apps/error-category";
import { APP_ACTIONS, isOfferedAction } from "../../connectors/power-apps/offered-actions";
import type { CatalogueEntry } from "../../connectors/shared/catalogue-entry";
import { filterAppReply, type AppRecord } from "../../connectors/power-apps/reply-filter";

const CLASSES: Record<string, string> = {
  fullName: "general-personal", positionTitle: "general-personal", name: "general", status: "general",
  sentiment: "opinion", notes: "restricted", workEmail: "general-personal",
};
const AUSTRALIA = "Australia";
const approved = (dataClasses: string[], residency: string | undefined = AUSTRALIA) => ({ dataClasses, residency });
const record = (overrides: Partial<AppRecord> = {}): AppRecord => ({
  scope: "network", sensitivity: "general", maskedFields: [],
  fields: { fullName: "Test Person One", positionTitle: "Director", sentiment: "warm", notes: "plant", mystery: "x" },
  ...overrides,
});
const run = (records: AppRecord[], entry: CatalogueEntry = approved(["general", "general-personal"]), ringFenced: string[] = ["retail-facing"]) =>
  filterAppReply({ records, fieldClasses: CLASSES, ringFencedScopes: ringFenced, catalogueEntry: entry });

describe("T-PAR-01 [FR-006, FR-013] filterAppReply", () => {
  it("PAR-02 and PAR-04 keep only fields of an approved class: no restricted, no opinion, no unknown", () => {
    expect(run([record()])).toEqual({ items: [{ fullName: "Test Person One", positionTitle: "Director" }], heldBack: null });
  });

  it("PAR-01 drops a restricted record and a ring-fenced record, even for a cleared caller", () => {
    const kept = record();
    const result = run([record({ sensitivity: "restricted" }), record({ scope: "retail-facing" }), kept]);
    expect(result.items).toHaveLength(1);
    // A record with no scope is not trusted either.
    expect(run([record({ scope: "" })]).items).toEqual([]);
  });

  it("PAR-01 reads the ring-fenced scopes it is given now, so a change between two calls is honoured (T-FLT-12)", () => {
    const records = [record({ scope: "network" })];
    expect(run(records, approved(["general-personal"]), []).items).toHaveLength(1);
    expect(run(records, approved(["general-personal"]), ["network"]).items).toHaveLength(0);
  });

  it("PAR-03 drops a field the web app masked for this caller", () => {
    const result = run([record({ maskedFields: ["positionTitle"] })]);
    expect(result.items).toEqual([{ fullName: "Test Person One" }]);
  });

  it("PAR-05 with no approved class gives no items and says why", () => {
    expect(run([record()], approved([]))).toEqual({ items: [], heldBack: "no_class_approved" });
  });

  it("PAR-05 leaves out a class the catalogue does not approve", () => {
    expect(run([record()], approved(["general"])).items).toEqual([]);
    expect(run([record({ fields: { name: "Test Org", fullName: "x" } })], approved(["general"])).items).toEqual([{ name: "Test Org" }]);
  });

  it("T-LOC-01 a location that is not recorded as Australia holds everything back", () => {
    for (const residency of [undefined, "", "<must be Australia>", "Singapore"]) {
      expect(run([record()], { dataClasses: ["general", "general-personal"], residency })).toEqual({ items: [], heldBack: "location_not_approved" });
    }
  });

  it("PAR-06 returns no record with no field left, and no count of what was left out", () => {
    const result = run([record({ fields: { sentiment: "warm", notes: "plant" } }), record({ sensitivity: "restricted" })]);
    expect(result).toEqual({ items: [], heldBack: null });
    expect(JSON.stringify(result)).not.toMatch(/count|total/i);
  });

  it("keeps nothing between calls and does not change what it was given", () => {
    const input = record();
    const before = structuredClone(input);
    run([input]);
    expect(input).toEqual(before);
  });
});

describe("T-CALLER-03 [FR-004] the closed list of actions", () => {
  it("offers exactly four reads", () => {
    expect(APP_ACTIONS.map((action) => action.id)).toEqual(["list-stakeholders", "read-person", "read-organisation", "list-organisation-people"]);
    expect(isOfferedAction("read-person")).toBe(true);
    for (const name of ["create-person", "delete-person", "update-person", "", "READ-PERSON", "read-person ", "__proto__", "constructor"]) {
      expect(isOfferedAction(name)).toBe(false);
    }
  });
});

describe("T-FLT-11 [FR-010] one table of error categories", () => {
  it("HTTP 400 bad_request is the form of the category bad_data, and the other eight keep their own codes", () => {
    expect(categoryOfStatus(400)).toBe("bad_data");
    expect(statusOfCategory("bad_data")).toBe(400);
    expect(statusOfCategory("unauthorised")).toBe(401);
    expect(statusOfCategory("forbidden")).toBe(403);
    expect(statusOfCategory("not_found")).toBe(404);
    expect(statusOfCategory("throttled")).toBe(429);
    expect(statusOfCategory("unavailable")).toBe(503);
    expect(statusOfCategory("timeout")).toBe(504);
    expect(categoryOfStatus(418)).toBe("unavailable");
  });
});
