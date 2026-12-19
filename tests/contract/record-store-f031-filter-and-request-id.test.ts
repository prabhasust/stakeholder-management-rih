// F-031 T008 (TS-02; FR-006, FR-017, FR-021; CR-F031-02): the two F-005 rules that every new shape keeps, for the five new
// fields and the digest choice table.
//   data class filter: a connector that is not approved for a column's data class does not send it, so it reads as null
//     (CF-09). `steward`, `user`, `channel` and `day` are general-personal; `lastRecertifiedOn` of a person is
//     general-personal; `confirmedOn` and the position and organisation `lastRecertifiedOn` are general.
//   request identifier: the identifier the caller sends is the one in the mock's request log for each new call, and the
//     connector creates one when none is sent.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { CallContext } from "../../connectors/record-store/port";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { requestLogOf } from "../support/records-connector-harness";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import {
  LEAD, requestContextWith, seededExternalPerson, seedRowsOf, startRegisterStoreHarness, twoHubUsers, type RegisterStoreHarness,
} from "../support/register-store-harness";

const [STEWARD] = twoHubUsers();
const LEAD_HUB_USER = resolveSeededUserId(LEAD) as string;
const MOMENT = "2026-12-14T01:00:00.000Z";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const choice = { user: LEAD_HUB_USER, channel: "teams", day: "monday", scope: "hub-wide", sensitivity: "general" };

/** A seeded record every business persona of the network scope reads (network, general), by entity set. */
function seededRecordId(entitySet: string, idColumn: string): string {
  const row = seedRowsOf(entitySet).find((record) => record.scope === "network" && record.sensitivity === "general");
  if (!row) throw new Error(`The records seed holds no network, general row of ${entitySet}.`);
  return row.mockSeedForm[idColumn] as string;
}

describe("CF-09 a column the caller's data classes do not allow reads as null", () => {
  // A create needs the responsible person (general-personal), so a connector approved for general only cannot create these
  // at all. The change of a seeded row shows the same filter: the general column is stored, the general-personal one is not.
  it.each([
    { table: "issue" as const, entitySet: "srih_issues", idColumn: "srih_issueid" },
    { table: "position" as const, entitySet: "srih_positions", idColumn: "srih_positionid" },
  ])("fr_001 $table: steward (general-personal) is not sent by a connector approved for general only", async ({ table, entitySet, idColumn }) => {
    const narrow = await startRegisterStoreHarness({}, { approvedDataClasses: ["general"] });
    try {
      const id = seededRecordId(entitySet, idColumn);
      const before = ok(await narrow.connector.readRecord(narrow.as(LEAD), table, id, ["title", "steward"]));
      const changed = await narrow.connector.updateRecord(narrow.as(LEAD), table, id, before.version, { title: "Changed in a contract test", steward: STEWARD });
      expect(changed.status).toBe("success");
      const after = ok(await narrow.connector.readRecord(narrow.as(LEAD), table, id, ["title", "steward"]));
      expect(after.title).toBe("Changed in a contract test");
      expect(after.steward ?? null).toBeNull();
    } finally {
      await narrow.close();
    }
  });

  it("fr_021 the digest choice's channel and day are general-personal: not sent by a connector approved for general only", async () => {
    const narrow = await startRegisterStoreHarness({}, { approvedDataClasses: ["general"] });
    try {
      // The required columns are dropped, so the store refuses the create; nothing is stored with the classes it may not hold.
      const created = await narrow.connector.createRecord(narrow.as(LEAD), "digest-choice", choice);
      expect(created.status).toBe("failure");
    } finally {
      await narrow.close();
    }
  });

  it("fr_006 a position's lastRecertifiedOn (general) is kept by a connector approved for general only", async () => {
    const narrow = await startRegisterStoreHarness({}, { approvedDataClasses: ["general"] });
    try {
      const id = seededRecordId("srih_positions", "srih_positionid");
      const before = ok(await narrow.connector.readRecord(narrow.as(LEAD), "position", id, ["title"]));
      ok(await narrow.connector.updateRecord(narrow.as(LEAD), "position", id, before.version, { lastRecertifiedOn: MOMENT, nextReviewDate: "2027-03-14" }));
      expect(ok(await narrow.connector.readRecord(narrow.as(LEAD), "position", id, ["lastRecertifiedOn"])).lastRecertifiedOn).toBe(MOMENT);
    } finally {
      await narrow.close();
    }
  });

  it("fr_006 a person's lastRecertifiedOn (general-personal) is not sent by a connector approved for general only", async () => {
    const narrow = await startRegisterStoreHarness({}, { approvedDataClasses: ["general"] });
    try {
      const id = seededExternalPerson().mockSeedForm.contactid as string;
      const before = ok(await narrow.connector.readRecord(narrow.as(LEAD), "person", id, ["familyName"]));
      // Every column of this change is general-personal, so nothing is left to send; the store keeps the row as it was.
      const result = await narrow.connector.updateRecord(narrow.as(LEAD), "person", id, before.version, { lastRecertifiedOn: MOMENT, nextReviewDate: "2027-06-14" });
      if (result.status === "success") {
        expect(ok(await narrow.connector.readRecord(narrow.as(LEAD), "person", id, ["lastRecertifiedOn"])).lastRecertifiedOn ?? null).toBeNull();
      }
    } finally {
      await narrow.close();
    }
  });
});

function asLead(requestIdentifier?: string): CallContext {
  return { ...harness.as(LEAD), requestContext: requestContextWith(requestIdentifier) };
}

const OPERATIONS: Array<[string, (id: string | undefined) => Promise<unknown>]> = [
  ["create an issue with a steward", (id) => harness.connector.createRecord(asLead(id), "issue", sample.issue({ steward: STEWARD }))],
  ["create a position with a steward", (id) => harness.connector.createRecord(asLead(id), "position", sample.position({ steward: STEWARD }))],
  ["create a digest choice", (id) => harness.connector.createRecord(asLead(id), "digest-choice", choice)],
  ["read a digest choice", async (id) => {
    const made = ok(await harness.connector.createRecord(harness.as(LEAD), "digest-choice", choice));
    return harness.connector.readRecord(asLead(id), "digest-choice", made.id, ["channel", "day"]);
  }],
  ["change a digest choice", async (id) => {
    const made = ok(await harness.connector.createRecord(harness.as(LEAD), "digest-choice", choice));
    return harness.connector.updateRecord(asLead(id), "digest-choice", made.id, made.version, { channel: "email" });
  }],
  ["recertify a position", async (id) => {
    const made = ok(await harness.connector.createRecord(harness.as(LEAD), "position", sample.position()));
    return harness.connector.updateRecord(asLead(id), "position", made.id, made.version, { lastRecertifiedOn: MOMENT, nextReviewDate: "2027-03-14" });
  }],
];

describe("SIM-CON-08 the caller's request id reaches the records mock on every new call", () => {
  it.each(OPERATIONS)("fr_021 %s carries the identifier the caller sent", async (_name, operation) => {
    const requestIdentifier = crypto.randomUUID();
    const result = await operation(requestIdentifier) as { status: string };
    expect(result.status).toBe("success");
    expect(requestLogOf(harness).filter((entry) => entry.requestIdentifier === requestIdentifier).length).toBeGreaterThan(0);
  });

  it.each(OPERATIONS)("fr_021 %s: with no identifier sent, one is created", async (_name, operation) => {
    const before = requestLogOf(harness).length;
    const result = await operation(undefined) as { status: string };
    expect(result.status).toBe("success");
    const made = requestLogOf(harness).slice(before).map((entry) => entry.requestIdentifier);
    expect(made.length).toBeGreaterThan(0);
    expect(made.every((identifier) => typeof identifier === "string" && identifier.length > 0)).toBe(true);
  });
});
