// F-025 T033 (TS-19; FR-006, FR-017, FR-018): the relationship status of many stakeholders is the status of each one's
// latest assessment, `not-assessed` for none, and null (masked) for a caller without the column profile, with no
// assessment read for that caller.
import { describe, expect, it } from "vitest";
import type { UserAccess } from "../../packages/access-model";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";
import { relationshipStatusesOf, relationshipStatusOf } from "../../services/bff/src/relationships/relationship-status";

const holder: UserAccess = {
  hubUserId: "00000000-0000-4000-8000-00000000a601", roles: ["relationship_owner"], scopes: ["network"], clearance: { network: "restricted" },
  holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
};
const noProfile: UserAccess = { ...holder, holdsColumnProfile: false, hiddenFields: ["assessment.statusRating"] };

const assessment = (id: string, stakeholder: string, statusRating: string, assessedOn: string) =>
  ({ id, version: "1", stakeholder, statusRating, assessedOn, createdOn: assessedOn });

const stored = [
  assessment("a1", "s-1", "strong", "2026-01-10T00:00:00.000Z"),
  assessment("a2", "s-1", "cooling", "2026-06-10T00:00:00.000Z"),
  assessment("a3", "s-2", "at-risk", "2026-05-01T00:00:00.000Z"),
];

function stubReader(user: UserAccess) {
  const reads: string[][] = [];
  const reader = {
    user: async () => user,
    listIn: async (_table: string, _field: string, values: readonly string[]) => {
      reads.push([...values]);
      return { ok: true as const, value: stored.filter((one) => values.includes(one.stakeholder)) };
    },
  } as unknown as RegisterReader;
  return { reader, reads };
}

describe("TS-19 relationship status of many stakeholders", () => {
  it("fr_006 each stakeholder gets the status of its latest assessment", async () => {
    const { reader } = stubReader(holder);
    const read = await relationshipStatusesOf(reader, ["s-1", "s-2"]);
    expect(read.ok && [...read.value]).toEqual([["s-1", "cooling"], ["s-2", "at-risk"]]);
  });

  it("fr_006 a stakeholder with no assessment is not-assessed", async () => {
    const { reader } = stubReader(holder);
    const read = await relationshipStatusesOf(reader, ["s-1", "s-9"]);
    expect(read.ok && read.value.get("s-9")).toBe("not-assessed");
  });

  it("fr_017 a caller without the column profile gets null for each, and no assessment is read", async () => {
    const { reader, reads } = stubReader(noProfile);
    const read = await relationshipStatusesOf(reader, ["s-1", "s-2"]);
    expect(read.ok && [...read.value]).toEqual([["s-1", null], ["s-2", null]]);
    expect(reads).toEqual([]);
  });

  it("fr_006 one stakeholder: the same answers, by id", async () => {
    const { reader } = stubReader(holder);
    const one = await relationshipStatusOf(reader, "s-1");
    expect(one.ok && one.value).toBe("cooling");
    const none = await relationshipStatusOf(reader, "s-9");
    expect(none.ok && none.value).toBe("not-assessed");
  });

  it("fr_018 an empty list asks for nothing", async () => {
    const { reader, reads } = stubReader(holder);
    const read = await relationshipStatusesOf(reader, []);
    expect(read.ok && read.value.size).toBe(0);
    expect(reads).toEqual([]);
  });
});
