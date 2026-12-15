// F-025 T033 (TS-19; FR-007, FR-017, FR-018, FR-019): the reads of assessments, as the user. A read that reaches the cap
// of 1,000 rows says `complete: false` and never returns more than the cap; the assessments of many stakeholders are
// asked for in batches of at most 100 ids; a caller without the column profile causes no assessment read at all.
import { describe, expect, it } from "vitest";
import type { UserAccess } from "../../packages/access-model";
import type { RegisterReader, RowsRead } from "../../services/bff/src/register/register-reads";
import { allAssessments, assessmentsOfStakeholders, READ_CAP_ROWS } from "../../services/bff/src/relationships/relationship-reads";

const holder: UserAccess = {
  hubUserId: "00000000-0000-4000-8000-00000000a601", roles: ["relationship_owner"], scopes: ["network"], clearance: { network: "restricted" },
  holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
};
const noProfile: UserAccess = { ...holder, holdsColumnProfile: false, hiddenFields: ["assessment.comment", "assessment.statusRating"] };

const row = (n: number) => ({ id: `a-${n}`, version: "1", stakeholder: `s-${n}`, statusRating: "steady" });
const rows = (count: number) => Array.from({ length: count }, (_, n) => row(n));

/** A reader that records what it was asked and answers from the lists it was given. */
function stubReader(user: UserAccess, all: RowsRead, inReads: Array<{ field: string; values: readonly string[] }> = []) {
  const asked = { listAll: 0, listIn: [] as number[] };
  const reader = {
    user: async () => user,
    listAll: async () => { asked.listAll += 1; return { ok: true as const, value: all }; },
    listIn: async (_table: string, field: string, values: readonly string[]) => {
      asked.listIn.push(values.length);
      inReads.push({ field, values });
      return { ok: true as const, value: values.map((value) => ({ id: `in-${value}`, version: "1", stakeholder: value })) };
    },
  } as unknown as RegisterReader;
  return { reader, asked };
}

describe("TS-19 the read cap", () => {
  it("fr_019 the cap is 1,000 rows", () => {
    expect(READ_CAP_ROWS).toBe(1000);
  });

  it("fr_019 a read that was cut short by the reader says complete: false", async () => {
    const { reader } = stubReader(holder, { rows: rows(1000), complete: false });
    const read = await allAssessments(reader);
    expect(read.ok && read.value.complete).toBe(false);
    expect(read.ok && read.value.rows).toHaveLength(1000);
  });

  it("fr_019 1,001 rows are cut to 1,000 and say complete: false, even if the reader said complete", async () => {
    const { reader } = stubReader(holder, { rows: rows(1001), complete: true });
    const read = await allAssessments(reader);
    expect(read.ok && read.value.rows).toHaveLength(1000);
    expect(read.ok && read.value.complete).toBe(false);
  });

  it("fr_019 1,000 rows read to the end are complete", async () => {
    const { reader } = stubReader(holder, { rows: rows(1000), complete: true });
    const read = await allAssessments(reader);
    expect(read.ok && read.value.complete).toBe(true);
  });
});

describe("TS-19 the batches", () => {
  it("fr_019 250 stakeholders are asked for in three batches of 100, 100 and 50", async () => {
    const ids = Array.from({ length: 250 }, (_, n) => `s-${n}`);
    const { reader, asked } = stubReader(holder, { rows: [], complete: true });
    const read = await assessmentsOfStakeholders(reader, ids);
    expect(asked.listIn).toEqual([100, 100, 50]);
    expect(read.ok && read.value).toHaveLength(250);
  });

  it("fr_019 asks by the stakeholder field and never twice for one id", async () => {
    const inReads: Array<{ field: string; values: readonly string[] }> = [];
    const { reader } = stubReader(holder, { rows: [], complete: true }, inReads);
    await assessmentsOfStakeholders(reader, ["s-1", "s-2", "s-1"]);
    expect(inReads).toEqual([{ field: "stakeholder", values: ["s-1", "s-2"] }]);
  });

  it("fr_019 no stakeholders means no read", async () => {
    const { reader, asked } = stubReader(holder, { rows: [], complete: true });
    const read = await assessmentsOfStakeholders(reader, []);
    expect(asked.listIn).toEqual([]);
    expect(read.ok && read.value).toEqual([]);
  });
});

describe("TS-19 a caller without the column profile", () => {
  it("fr_007 causes no assessment read for the whole list or for a batch", async () => {
    const { reader, asked } = stubReader(noProfile, { rows: rows(5), complete: true });
    const all = await allAssessments(reader);
    const some = await assessmentsOfStakeholders(reader, ["s-1"]);
    expect(asked.listAll).toBe(0);
    expect(asked.listIn).toEqual([]);
    expect(all.ok && all.value).toEqual({ rows: [], complete: true });
    expect(some.ok && some.value).toEqual([]);
  });
});
