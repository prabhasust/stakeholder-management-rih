// F-035 T015 (TS-19; FR-002, FR-005, FR-008; data-model.md section 4, research R-09): the user's record set. Followed (a follow
// row of the caller with `following: true`) united with owned (a current primary or secondary owner of a person or
// organisation; the responsible person of an issue or commitment). Every record is then read as the user, in `whereIn`
// batches of at most 100 ids, and only records that come back and are not soft-deleted stay. At most 500 followed and 500
// owned are considered; beyond that the answer says `complete: false`. A commitment is never in the followed set.
// Written first: it fails until T016 builds `act/record-set.ts`.
import { describe, expect, it } from "vitest";
import type { UserAccess } from "../../packages/access-model";
import type { RegisterReader, RowsRead } from "../../services/bff/src/register/register-reads";
import { FOLLOWED_CAP, OWNED_CAP, recordSetOf } from "../../services/bff/src/activity/record-set";

const ME = "00000000-0000-4000-8000-00000000c501";
const COLLEAGUE = "00000000-0000-4000-8000-00000000c502";
const NOW = new Date("2026-12-10T01:00:00Z");
const user: UserAccess = { hubUserId: ME, roles: ["relationship_owner"], scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [] };

type Row = Record<string, unknown> & { id: string };
interface Holdings {
  follows?: Row[];
  assignments?: Row[];
  issues?: Row[];
  commitments?: Row[];
  /** The ids of each table that the user may open (the others come back missing). */
  openable?: Partial<Record<string, string[]>>;
  /** Rows the store returns for a record read, by table, to add a `removal`. */
  removal?: Record<string, "soft-deleted" | "archived">;
}

/** A reader that records what it was asked and answers from what it holds. */
function stubReader(held: Holdings, over: { incomplete?: Partial<Record<string, boolean>> } = {}) {
  const asked = {
    listAll: [] as Array<{ table: string; where?: unknown }>,
    listIn: [] as Array<{ table: string; field: string; count: number; includeArchived?: boolean; fields?: string[] }>,
  };
  const all = (table: string): RowsRead => {
    const rows = table === "follow" ? held.follows : table === "relationship-assignment" ? held.assignments : table === "issue" ? held.issues : table === "commitment" ? held.commitments : [];
    return { rows: (rows ?? []) as never, complete: over.incomplete?.[table] !== true };
  };
  const reader = {
    user: async () => user,
    listAll: async (table: string, query: { where?: unknown }) => { asked.listAll.push({ table, where: query.where }); return { ok: true as const, value: all(table) }; },
    listIn: async (table: string, field: string, values: readonly string[], query: { includeArchived?: boolean; fields?: string[] } = {}) => {
      asked.listIn.push({ table, field, count: values.length, includeArchived: query.includeArchived, fields: query.fields });
      const open = held.openable?.[table];
      const rows = values.filter((id) => open === undefined || open.includes(id)).map((id) => ({ id, version: "1", ...(held.removal?.[id] ? { removal: held.removal[id] } : {}) }));
      return { ok: true as const, value: rows };
    },
  } as unknown as RegisterReader;
  return { reader, asked };
}

const follow = (kind: string, id: string, extra: object = {}): Row => ({ id: `f-${id}`, follower: ME, recordTable: kind, record: id, following: true, ...extra });
const assignment = (stakeholder: string, type: string, extra: object = {}): Row => ({ id: `a-${stakeholder}-${type}`, stakeholder, internalUser: ME, assignmentType: type, ...extra });

describe("TS-19 the set is followed united with owned", () => {
  it("fr_002 a followed person, a primary-owned organisation, a secondary-owned person, an issue and a commitment I am responsible for", async () => {
    const { reader } = stubReader({
      follows: [follow("person", "p1")],
      assignments: [assignment("organisation:o1", "primary-owner"), assignment("person:p2", "secondary")],
      issues: [{ id: "i1", responsiblePerson: ME }],
      commitments: [{ id: "c1", responsiblePerson: ME }],
    });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.value.followed).toEqual([{ table: "person", id: "p1" }]);
    expect(read.value.owned).toEqual(expect.arrayContaining([
      { table: "organisation", id: "o1" }, { table: "person", id: "p2" }, { table: "issue", id: "i1" }, { table: "commitment", id: "c1" },
    ]));
    expect(read.value.owned).toHaveLength(4);
    expect(read.value.complete).toBe(true);
  });

  it("fr_002 the follow rows asked for are the caller's own and active", async () => {
    const { reader, asked } = stubReader({});
    await recordSetOf(reader, NOW);
    expect(asked.listAll.find((call) => call.table === "follow")?.where).toEqual({ follower: ME, following: true });
    expect(asked.listAll.find((call) => call.table === "relationship-assignment")?.where).toEqual({ internalUser: ME });
    expect(asked.listAll.find((call) => call.table === "issue")?.where).toEqual({ responsiblePerson: ME });
    expect(asked.listAll.find((call) => call.table === "commitment")?.where).toEqual({ responsiblePerson: ME });
  });

  it("fr_002 an owner assignment that has ended, and a steward, are not ownership", async () => {
    const { reader } = stubReader({
      assignments: [
        assignment("person:ended", "primary-owner", { end: "2026-12-01T00:00:00Z" }),
        assignment("person:steward", "steward"),
        assignment("person:future-end", "secondary", { end: "2027-01-01T00:00:00Z" }),
      ],
    });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.owned).toEqual([{ table: "person", id: "future-end" }]);
  });

  it("fr_002 a record both followed and owned is in both lists and once in each", async () => {
    const { reader } = stubReader({ follows: [follow("person", "p1"), follow("person", "p1", { id: "f-again" })], assignments: [assignment("person:p1", "primary-owner")] });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.followed).toEqual([{ table: "person", id: "p1" }]);
    expect(read.ok && read.value.owned).toEqual([{ table: "person", id: "p1" }]);
  });

  it("fr_002 a commitment is never in the followed set, even if a row says so (it is owned or nothing)", async () => {
    const { reader } = stubReader({ follows: [follow("commitment", "c9")], commitments: [] });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.followed).toEqual([]);
  });

  it("fr_002 a follow row naming a kind that cannot be followed, or another user's row, adds nothing", async () => {
    const { reader } = stubReader({ follows: [follow("interaction", "x1"), follow("person", "p5", { follower: COLLEAGUE })] });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.followed).toEqual([]);
  });
});

describe("TS-19 only records the user can open now stay (FR-008, FR-013)", () => {
  it("fr_008 a followed record the user can no longer open drops out, and so does a soft-deleted one", async () => {
    const { reader } = stubReader({
      follows: [follow("person", "visible"), follow("person", "hidden"), follow("organisation", "gone")],
      openable: { person: ["visible"], organisation: ["gone"] },
      removal: { gone: "soft-deleted" },
    });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.followed).toEqual([{ table: "person", id: "visible" }]);
  });

  it("fr_008 an owned commitment with a soft-deleted removal drops out", async () => {
    const { reader } = stubReader({ commitments: [{ id: "c1", responsiblePerson: ME }, { id: "c2", responsiblePerson: ME }], removal: { c1: "soft-deleted" } });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.owned).toEqual([{ table: "commitment", id: "c2" }]);
  });

  it("fr_003 an archived record stays in the set, so its 'archived' entry can be shown: the read asks for archived rows too", async () => {
    const { reader, asked } = stubReader({ commitments: [{ id: "c1", responsiblePerson: ME }], removal: { c1: "archived" } });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.owned).toEqual([{ table: "commitment", id: "c1" }]);
    expect(asked.listIn.every((call) => call.includeArchived === true)).toBe(true);
  });

  it("fr_008 only the removal field is asked for, and only on a commitment (the other tables have none)", async () => {
    const { reader, asked } = stubReader({ follows: [follow("person", "p1")], commitments: [{ id: "c1", responsiblePerson: ME }] });
    await recordSetOf(reader, NOW);
    expect(asked.listIn.find((call) => call.table === "commitment")?.fields).toEqual(["removal"]);
    expect(asked.listIn.find((call) => call.table === "person")?.fields).toEqual([]);
  });
});

describe("TS-19 the caps and the batches", () => {
  it("fr_005 the caps are 500 and 500", () => {
    expect([FOLLOWED_CAP, OWNED_CAP]).toEqual([500, 500]);
  });

  it("fr_005 501 follows give complete: false and 500 are considered", async () => {
    const follows = Array.from({ length: 501 }, (_, n) => follow("person", `p${String(n).padStart(3, "0")}`));
    const { reader } = stubReader({ follows });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.complete).toBe(false);
    expect(read.ok && read.value.followed).toHaveLength(500);
  });

  it("fr_005 501 owned records give complete: false and 500 are considered", async () => {
    const issues = Array.from({ length: 501 }, (_, n) => ({ id: `i${n}`, responsiblePerson: ME }));
    const { reader } = stubReader({ issues });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.complete).toBe(false);
    expect(read.ok && read.value.owned).toHaveLength(500);
  });

  it("fr_005 500 of each, read to the end, are complete", async () => {
    const follows = Array.from({ length: 500 }, (_, n) => follow("person", `p${n}`));
    const issues = Array.from({ length: 500 }, (_, n) => ({ id: `i${n}`, responsiblePerson: ME }));
    const { reader } = stubReader({ follows, issues });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.complete).toBe(true);
  });

  it("fr_005 a read the store cut short also gives complete: false", async () => {
    const { reader } = stubReader({ follows: [follow("person", "p1")] }, { incomplete: { follow: true } });
    const read = await recordSetOf(reader, NOW);
    expect(read.ok && read.value.complete).toBe(false);
  });

  it("fr_008 250 followed people are read in batches of 100, 100 and 50, by id", async () => {
    const follows = Array.from({ length: 250 }, (_, n) => follow("person", `p${n}`));
    const { reader, asked } = stubReader({ follows });
    await recordSetOf(reader, NOW);
    const person = asked.listIn.filter((call) => call.table === "person");
    expect(person.map((call) => call.count)).toEqual([100, 100, 50]);
    expect(person.every((call) => call.field === "id")).toBe(true);
  });

  it("fr_008 an empty set makes no record read at all", async () => {
    const { reader, asked } = stubReader({});
    const read = await recordSetOf(reader, NOW);
    expect(asked.listIn).toEqual([]);
    expect(read.ok && read.value).toEqual({ followed: [], owned: [], complete: true });
  });
});

describe("TS-19 a failed read is a failed read", () => {
  it("fr_008 a store failure is returned as it is, never as an empty set", async () => {
    const failure = { ok: false as const, failure: { status: "failure" as const, error: { category: "unavailable" } } };
    const reader = { user: async () => user, listAll: async () => failure, listIn: async () => failure } as unknown as RegisterReader;
    const read = await recordSetOf(reader, NOW);
    expect(read.ok).toBe(false);
  });
});
