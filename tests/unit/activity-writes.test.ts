// F-035 T017 (TS-14 unit part; FR-003, FR-009, FR-010, FS-COM-01, FS-COM-03, FS-POS-01, FS-REG-01, FS-REG-06; data-model.md section 2, research R-03, R-12): `activityWriteOf` is the one
// writer of activity entries. For each change of data-model section 2 it returns exactly the entry the table names, with
// `actor` the caller and `actorName` the name at the time; field names that are `opinion` in the canonical schemas are
// dropped, and a change whose names are all opinion gives no entry; a soft delete gives none; and a large interaction's
// entries are split into change sets of 2 to 60 writes, written before the interaction's own set. Ids hold the revision and
// never the time of the call. Written first: it fails until T018 builds `act/activity-writes.ts`.
import { describe, expect, it } from "vitest";
import type { TableSchema } from "../../packages/canonical-model/schemas";
import { activityWriteOf, entrySetsOf, type ActivityChange } from "../../services/bff/src/activity/activity-writes";
import { activityId } from "../../services/bff/src/activity/activity-ids";

const ME = "00000000-0000-4000-8000-00000000d501";
const OWNER = "00000000-0000-4000-8000-00000000d502";
const RECORD = "00000000-0000-4000-8000-00000000d503";
const OTHER = "00000000-0000-4000-8000-00000000d504";
const AT = "2026-12-10T01:00:00.000Z";

const base = { record: RECORD, revision: "4", actor: { hubUserId: ME, name: "Sam Example" }, occurredOn: AT } as const;
const change = (more: Partial<ActivityChange> & Pick<ActivityChange, "recordTable" | "change">): ActivityChange => ({ ...base, ...more } as ActivityChange);

/** The entry of a change, or a failure of the test when the change gave none. */
function entryOf(input: ActivityChange) {
  const write = activityWriteOf(input);
  if (!write) throw new Error(`no entry for ${input.recordTable} ${input.change}`);
  if (write.action !== "create") throw new Error(`expected a create write, got ${write.action}`);
  expect(write.table).toBe("activity");
  return write;
}

describe("TS-14 each change gives exactly the entry the table names", () => {
  it("fr_003 created (person): the record, the kind, the time, the caller and the name as it was, and nothing else", () => {
    const write = entryOf(change({ recordTable: "person", change: "created" }));
    expect(write.fields).toEqual({ recordTable: "person", record: RECORD, change: "created", occurredOn: AT, actor: ME, actorName: "Sam Example" });
    expect(write.id).toBe(activityId({ record: RECORD, change: "created", revision: "4" }));
  });

  it("fr_003 owner-added and owner-removed (person, organisation) name the owner and the role", () => {
    for (const kind of ["person", "organisation"] as const) {
      for (const which of ["owner-added", "owner-removed"] as const) {
        const { fields } = entryOf(change({ recordTable: kind, change: which, person: OWNER, ownerRole: "secondary" }));
        expect(fields).toMatchObject({ change: which, person: OWNER, ownerRole: "secondary" });
      }
    }
  });

  it("fr_003 moved-organisation (person) names the organisation moved to", () => {
    const { fields } = entryOf(change({ recordTable: "person", change: "moved-organisation", related: OTHER }));
    expect(fields).toMatchObject({ change: "moved-organisation", relatedTable: "organisation", related: OTHER });
  });

  it("fr_003 interaction-confirmed (person, organisation) names the interaction", () => {
    for (const kind of ["person", "organisation"] as const) {
      const { fields } = entryOf(change({ recordTable: kind, change: "interaction-confirmed", related: OTHER }));
      expect(fields).toMatchObject({ change: "interaction-confirmed", relatedTable: "interaction", related: OTHER });
    }
  });

  it("fr_003 details-updated (person, organisation) keeps field names only, comma-separated", () => {
    const { fields } = entryOf(change({ recordTable: "person", change: "details-updated", fieldNames: ["positionTitle", "workPhone"] }));
    expect(fields).toMatchObject({ change: "details-updated", fieldNames: "positionTitle,workPhone" });
    expect(JSON.stringify(fields)).not.toMatch(/"newValue"/);
  });

  it("fr_003 status-changed (issue) holds the new status; (commitment) is not written here, its history row is the source", () => {
    expect(entryOf(change({ recordTable: "issue", change: "status-changed", newValue: "Under review" })).fields).toMatchObject({ newValue: "Under review" });
    expect(activityWriteOf(change({ recordTable: "commitment", change: "status-changed", newValue: "done" }))).toBeUndefined();
  });

  it("fr_003 owner-changed (issue) names the new responsible person; (commitment) is not written here", () => {
    expect(entryOf(change({ recordTable: "issue", change: "owner-changed", person: OWNER })).fields).toMatchObject({ person: OWNER });
    expect(activityWriteOf(change({ recordTable: "commitment", change: "owner-changed", person: OWNER }))).toBeUndefined();
  });

  it("fr_003 due-date-changed and a commitment's created are not written here (the history row is the source)", () => {
    expect(activityWriteOf(change({ recordTable: "commitment", change: "due-date-changed", newValue: "2026-12-20" }))).toBeUndefined();
    expect(activityWriteOf(change({ recordTable: "commitment", change: "created" }))).toBeUndefined();
  });

  it("fr_003 text-updated (issue) keeps the state of play and description names only", () => {
    expect(entryOf(change({ recordTable: "issue", change: "text-updated", fieldNames: ["stateOfPlay", "description"] })).fields).toMatchObject({ fieldNames: "stateOfPlay,description" });
    expect(entryOf(change({ recordTable: "issue", change: "text-updated", fieldNames: ["stateOfPlay", "title"] })).fields).toMatchObject({ fieldNames: "stateOfPlay" });
    expect(activityWriteOf(change({ recordTable: "issue", change: "text-updated", fieldNames: ["title", "issueType", "category"] }))).toBeUndefined();
  });

  it("fr_003 stakeholder-linked (issue) names the person or organisation linked", () => {
    expect(entryOf(change({ recordTable: "issue", change: "stakeholder-linked", relatedTable: "person", related: OTHER })).fields).toMatchObject({ relatedTable: "person", related: OTHER });
    expect(activityWriteOf(change({ recordTable: "issue", change: "stakeholder-linked", relatedTable: "interaction", related: OTHER }))).toBeUndefined();
  });

  it("fr_003 archived is written for all four kinds, and overdue is never written (it is worked out)", () => {
    for (const kind of ["person", "organisation", "issue", "commitment"] as const) expect(entryOf(change({ recordTable: kind, change: "archived" })).fields).toMatchObject({ change: "archived", recordTable: kind });
    expect(activityWriteOf(change({ recordTable: "commitment", change: "overdue" as never }))).toBeUndefined();
  });

  it("fr_009 a soft delete gives no entry", () => {
    expect(activityWriteOf(change({ recordTable: "person", change: "archived", removal: "soft-deleted" }))).toBeUndefined();
    expect(activityWriteOf(change({ recordTable: "commitment", change: "archived", removal: "soft-deleted" }))).toBeUndefined();
  });

  it("fr_003 a change kind that does not belong to the record's kind gives no entry (fail closed)", () => {
    expect(activityWriteOf(change({ recordTable: "issue", change: "details-updated", fieldNames: ["title"] }))).toBeUndefined();
    expect(activityWriteOf(change({ recordTable: "organisation", change: "moved-organisation", related: OTHER }))).toBeUndefined();
    expect(activityWriteOf(change({ recordTable: "person", change: "due-date-changed", newValue: "2026-12-20" }))).toBeUndefined();
  });

  it("fr_003 an entry can never name no actor: a change with no caller gives no entry (a system entry is written only by the pack)", () => {
    expect(activityWriteOf({ ...change({ recordTable: "person", change: "created" }), actor: undefined } as never)).toBeUndefined();
  });
});

describe("TS-14 opinion fields are never named (FR-010, R-12)", () => {
  // No field of a person, organisation or issue is an opinion today, so the rule is shown against a schema that has one.
  const withOpinion = (table: string): TableSchema => ({
    $id: table, title: table, type: "object", additionalProperties: false, "x-table": table, "x-scope-rule": "no-parent", "x-includes": [], "x-required-on-create": [],
    properties: {
      positionTitle: { type: "string", "x-data-class": "general-personal" },
      sentimentNote: { type: "string", "x-data-class": "opinion", "x-secured": true },
      workPhone: { type: "string", "x-data-class": "general-personal" },
    },
  } as TableSchema);

  it("fr_010 an opinion field name is dropped and the rest are kept", () => {
    const write = activityWriteOf(change({ recordTable: "person", change: "details-updated", fieldNames: ["positionTitle", "sentimentNote", "workPhone"] }), withOpinion);
    expect(write?.action === "create" && write.fields.fieldNames).toBe("positionTitle,workPhone");
  });

  it("fr_010 a change whose names are all opinion gives no entry", () => {
    expect(activityWriteOf(change({ recordTable: "person", change: "details-updated", fieldNames: ["sentimentNote"] }), withOpinion)).toBeUndefined();
  });

  it("fr_010 a name the table does not have is dropped too, and so are repeats; at most 20 names are kept", () => {
    const write = activityWriteOf(change({ recordTable: "person", change: "details-updated", fieldNames: ["positionTitle", "positionTitle", "notAField"] }), withOpinion);
    expect(write?.action === "create" && write.fields.fieldNames).toBe("positionTitle");
  });

  it("fr_010 the real person schema: a sentiment-like name that is not a person field is dropped", () => {
    expect(activityWriteOf(change({ recordTable: "person", change: "details-updated", fieldNames: ["sentiment", "stakeholderViews"] }))).toBeUndefined();
  });
});

describe("TS-14 the id holds the revision and no call time", () => {
  it("fr_003 the same change in a second door call gives the same id; a later revision gives another", () => {
    const first = entryOf(change({ recordTable: "person", change: "created" })).id;
    const again = entryOf({ ...change({ recordTable: "person", change: "created" }), occurredOn: "2027-01-01T00:00:00.000Z" }).id;
    expect(again).toBe(first);
    expect(entryOf(change({ recordTable: "person", change: "created", revision: "5" })).id).not.toBe(first);
  });
});

describe("TS-14 an interaction's entries go in change sets of 2 to 60 writes, written before the interaction's own set (R-03)", () => {
  const entries = (count: number) => Array.from({ length: count }, (_, n) => ({ n }));
  const sizes = (sets: unknown[][]) => sets.map((set) => set.length);

  it("fr_003 when the entries fit beside the interaction's writes they go in its set, all or nothing", () => {
    const split = entrySetsOf(entries(9), 51);
    expect(split.withInteraction).toHaveLength(9);
    expect(split.separate).toEqual([]);
  });

  it("fr_003 80 entries with 51 interaction writes give sets of 60 and 20, then the interaction's set", () => {
    const split = entrySetsOf(entries(80), 51);
    expect(split.withInteraction).toEqual([]);
    expect(sizes(split.separate)).toEqual([60, 20]);
  });

  it("fr_003 61 entries give 59 and 2, never 60 and 1", () => {
    expect(sizes(entrySetsOf(entries(61), 51).separate)).toEqual([59, 2]);
  });

  it("fr_003 121 entries give 60, 59 and 2", () => {
    expect(sizes(entrySetsOf(entries(121), 51).separate)).toEqual([60, 59, 2]);
  });

  it("fr_003 the boundary: B plus n of 60 stays in one set, 61 splits", () => {
    expect(entrySetsOf(entries(9), 51).separate).toEqual([]);
    expect(sizes(entrySetsOf(entries(10), 51).separate)).toEqual([10]);
  });

  it("fr_003 every set is 2 to 60 writes, nothing is lost or repeated, and order is kept, for every count that splits", () => {
    for (let count = 10; count <= 200; count += 1) {
      const split = entrySetsOf(entries(count), 51);
      expect(split.separate.length, `n=${count}`).toBeGreaterThan(0);
      for (const set of split.separate) {
        expect(set.length, `n=${count}`).toBeGreaterThanOrEqual(2);
        expect(set.length, `n=${count}`).toBeLessThanOrEqual(60);
      }
      expect(split.separate.flat().map((item) => item.n), `n=${count}`).toEqual(entries(count).map((item) => item.n));
    }
  });

  it("fr_003 no entries give no sets", () => {
    expect(entrySetsOf(entries(0), 51)).toEqual({ withInteraction: [], separate: [] });
  });
});
