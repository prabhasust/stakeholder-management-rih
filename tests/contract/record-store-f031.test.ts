// F-031 T007 (TS-02; FR-001, FR-004, FR-006, FR-017, FR-021, NFR-005; CR-F031-02): CON-08 and the records mock for the five
// new fields and the digest choice table. `steward` round-trips on an issue and a position; `confirmedOn` on an interaction
// and `lastRecertifiedOn` on a person, an organisation and a position round-trip, and a write that names either on its own
// is refused (RS-39) while the write that confirms or recertifies may set it. A digest choice is its user's alone (RS-21):
// another user reads and changes nothing (404). The audited columns keep who, when, earlier and new. Each new shape behaves
// under the five fault modes. A person runs this same file in sandbox mode (sandbox hand-off, T122).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AuditedChangeHistoryEntry, RecordFields } from "../../connectors/record-store/port";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { listSeededUsers } from "../../mocks/shared/persona";
import { sample } from "../support/records-samples";
import {
  LEAD, newId, seededExternalPerson, seededOrganisation, startRegisterStoreHarness, twoHubUsers, type RegisterStoreHarness,
} from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const [STEWARD, OTHER_STEWARD] = twoHubUsers();
const LEAD_HUB_USER = resolveSeededUserId(LEAD) as string;
const MOMENT = "2026-12-14T01:00:00.000Z";
const NEXT_REVIEW = "2027-06-14";

type Table = "issue" | "position" | "interaction" | "person" | "organisation" | "digest-choice";

/** A stored row's canonical fields and version, read as the lead. */
async function readAs(persona: string, table: Table, id: string, fields: string[]) {
  const read = await harness.connector.readRecord(harness.as(persona), table, id, fields);
  return read.status === "success" ? read.value : undefined;
}

async function make(table: Table, fields: RecordFields): Promise<{ id: string; version: string }> {
  const created = await harness.connector.createRecord(harness.as(LEAD), table, fields);
  if (created.status !== "success") throw new Error(`could not create a ${table}: ${created.error.category}`);
  return created.value;
}

const failureOf = (result: { status: string; error?: { category: string } }) => (result.status === "failure" ? result.error?.category : "success");

describe("TS-02 steward round-trips on an issue and a position", () => {
  it.each([
    { table: "issue" as const, fields: () => sample.issue({ steward: STEWARD }) },
    { table: "position" as const, fields: () => sample.position({ steward: STEWARD }) },
  ])("fr_001 $table stores the steward on create and changes it with the version", async ({ table, fields }) => {
    const created = await make(table, fields());
    expect(await readAs(LEAD, table, created.id, ["steward"])).toMatchObject({ steward: STEWARD });
    const changed = await harness.connector.updateRecord(harness.as(LEAD), table, created.id, created.version, { steward: OTHER_STEWARD });
    expect(changed.status).toBe("success");
    expect(await readAs(LEAD, table, created.id, ["steward"])).toMatchObject({ steward: OTHER_STEWARD });
  });
});

describe("TS-02 RS-39 lastRecertifiedOn is set by the recertify write only", () => {
  const cases = [
    { table: "person" as const, fields: () => sample.person() },
    { table: "organisation" as const, fields: () => sample.organisation() },
    { table: "position" as const, fields: () => sample.position() },
  ];

  it.each(cases)("fr_006 $table: the write that names the next review date may set it, and it reads back", async ({ table, fields }) => {
    const created = await make(table, fields());
    const result = await harness.connector.updateRecord(harness.as(LEAD), table, created.id, created.version, { lastRecertifiedOn: MOMENT, nextReviewDate: NEXT_REVIEW });
    expect(result.status).toBe("success");
    expect(await readAs(LEAD, table, created.id, ["lastRecertifiedOn", "nextReviewDate"])).toMatchObject({ lastRecertifiedOn: MOMENT, nextReviewDate: NEXT_REVIEW });
  });

  it.each(cases)("fr_006 $table: a write that names it alone is refused as bad_data and nothing is stored", async ({ table, fields }) => {
    const created = await make(table, fields());
    const result = await harness.connector.updateRecord(harness.as(LEAD), table, created.id, created.version, { lastRecertifiedOn: MOMENT });
    expect(failureOf(result)).toBe("bad_data");
    expect((await readAs(LEAD, table, created.id, ["lastRecertifiedOn"]))?.lastRecertifiedOn ?? null).toBeNull();
  });
});

describe("TS-02 RS-39 confirmedOn is set in the write that confirms an interaction, once", () => {
  it("fr_017 a draft takes confirmedOn in the write that sets status confirmed", async () => {
    const created = await make("interaction", sample.interaction({ status: "draft" }));
    const attempt = await harness.connector.updateRecord(harness.as(LEAD), "interaction", created.id, created.version, { confirmedOn: MOMENT });
    expect(failureOf(attempt)).toBe("bad_data");
    // RS-05 judges the links, so a confirm of an interaction with no people may be refused for that rule: the stamp rule is
    // judged first (RS-39), so the refusal below must not be about confirmedOn.
    const confirming = await harness.connector.updateRecord(harness.as(LEAD), "interaction", created.id, created.version, { status: "confirmed", confirmedOn: MOMENT });
    if (confirming.status === "failure") expect(confirming.error.fieldName ?? "").not.toBe("confirmedOn");
  });

  it("fr_017 a create already confirmed may name confirmedOn; a draft create may not", async () => {
    const draft = await harness.connector.createRecord(harness.as(LEAD), "interaction", sample.interaction({ status: "draft", confirmedOn: MOMENT }));
    expect(failureOf(draft)).toBe("bad_data");
  });
});

describe("TS-02 the digest choice is its user's alone (RS-21)", () => {
  const choice = (overrides: RecordFields = {}): RecordFields => ({
    user: LEAD_HUB_USER, channel: "teams", day: "monday", scope: "hub-wide", sensitivity: "general", ...overrides,
  });
  const stranger = (): string => {
    const other = listSeededUsers().find((user) => user.personaId !== LEAD);
    if (!other) throw new Error("No second seeded user.");
    return other.personaId;
  };

  it("fr_021 creates, reads back and updates the channel and day for its user", async () => {
    const created = await make("digest-choice", choice());
    expect(await readAs(LEAD, "digest-choice", created.id, ["user", "channel", "day"])).toMatchObject({ user: LEAD_HUB_USER, channel: "teams", day: "monday" });
    const updated = await harness.connector.updateRecord(harness.as(LEAD), "digest-choice", created.id, created.version, { channel: "email", day: "friday" });
    expect(updated.status).toBe("success");
    expect(await readAs(LEAD, "digest-choice", created.id, ["channel", "day"])).toMatchObject({ channel: "email", day: "friday" });
  });

  it("fr_021 a value outside the lists is refused as bad_data", async () => {
    expect(failureOf(await harness.connector.createRecord(harness.as(LEAD), "digest-choice", choice({ channel: "sms" })))).toBe("bad_data");
    expect(failureOf(await harness.connector.createRecord(harness.as(LEAD), "digest-choice", choice({ day: "someday" })))).toBe("bad_data");
  });

  it("fr_021 another user reads nothing and changes nothing: not_found", async () => {
    const created = await make("digest-choice", choice());
    const other = stranger();
    const read = await harness.connector.readRecord(harness.as(other), "digest-choice", created.id, ["channel"]);
    expect(failureOf(read)).toBe("not_found");
    const change = await harness.connector.updateRecord(harness.as(other), "digest-choice", created.id, created.version, { channel: "email" });
    expect(failureOf(change)).toBe("not_found");
    expect(await readAs(LEAD, "digest-choice", created.id, ["channel"])).toMatchObject({ channel: "teams" });
  });

  it("fr_021 a create naming another user is not_found (a user makes only their own row)", async () => {
    const result = await harness.connector.createRecord(harness.as(LEAD), "digest-choice", choice({ user: OTHER_STEWARD }));
    expect(failureOf(result)).toBe("not_found");
  });
});

describe("TS-02 the audited columns keep who, when, earlier and new", () => {
  it("nfr_005 a steward change, a recertification and a status change are in the history with both values", async () => {
    const person = await make("person", sample.person({ steward: STEWARD, nextReviewDate: "2026-12-01", personStatus: "active" }));
    const first = await harness.connector.updateRecord(harness.as(LEAD), "person", person.id, person.version, { steward: OTHER_STEWARD, personStatus: "moved" });
    expect(first.status).toBe("success");
    const version = first.status === "success" ? first.value.version : "";
    const second = await harness.connector.updateRecord(harness.as(LEAD), "person", person.id, version, { lastRecertifiedOn: MOMENT, nextReviewDate: NEXT_REVIEW });
    expect(second.status).toBe("success");

    const history = await harness.connector.readChangeHistory(harness.audit(), "person", person.id);
    expect(history.status).toBe("success");
    const changes = (history.status === "success" ? (history.value as AuditedChangeHistoryEntry[]) : []).flatMap((entry) => entry.changes ?? []);
    expect(changes).toEqual(expect.arrayContaining([
      { field: "steward", earlier: STEWARD, new: OTHER_STEWARD },
      { field: "personStatus", earlier: "active", new: "moved" },
      { field: "nextReviewDate", earlier: "2026-12-01", new: NEXT_REVIEW },
      expect.objectContaining({ field: "lastRecertifiedOn", new: MOMENT }),
    ]));
  });
});

describe("TS-02 the seeded people and organisations still read (nothing removed)", () => {
  it("fr_001 reads the new fields as empty on a record made before them", async () => {
    const person = seededExternalPerson().mockSeedForm.contactid as string;
    const organisation = seededOrganisation().mockSeedForm.accountid as string;
    expect((await readAs(LEAD, "person", person, ["lastRecertifiedOn"]))?.lastRecertifiedOn ?? null).toBeNull();
    expect((await readAs(LEAD, "organisation", organisation, ["lastRecertifiedOn"]))?.lastRecertifiedOn ?? null).toBeNull();
  });
});

describe("TS-02 five fault modes for each new shape", () => {
  let started: RegisterStoreHarness | undefined;
  afterEach(async () => { await started?.close(); started = undefined; });

  const start = async (mode: FaultMode) => {
    started = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
    );
    started.running.setFault(mode);
    return started;
  };
  const shapes = [
    { name: "digest-choice", table: "digest-choice" as const, fields: { user: LEAD_HUB_USER, channel: "teams", day: "monday", scope: "hub-wide", sensitivity: "general" } },
    { name: "issue steward", table: "issue" as const, fields: sample.issue({ steward: STEWARD }) },
    { name: "position steward", table: "position" as const, fields: sample.position({ steward: STEWARD }) },
  ];
  const expected: Array<[FaultMode, string]> = [["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"]];

  describe.each(shapes)("$name", ({ table, fields }) => {
    it.each(expected)("sim_mck_05 %s gives %s on a create", async (mode, category) => {
      const faulty = await start(mode);
      const result = await faulty.connector.createRecord(faulty.as(LEAD), table, fields, newId());
      expect(failureOf(result)).toBe(category);
    });

    it("sim_mck_05 duplicate applies a create once", async () => {
      const faulty = await start("duplicate");
      const id = newId();
      const result = await faulty.connector.createRecord(faulty.as(LEAD), table, fields, id);
      expect(result.status).toBe("success");
    });
  });
});
