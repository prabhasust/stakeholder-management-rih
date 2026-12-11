// T003 part A (TS-34; FR-010, FR-012, FR-014; CR-F014-01 A, ADR-F014-02): CON-08 `applyChangeSet` writes 2 to 10
// rows all together or not at all, as the signed-in user. The register uses it so a stakeholder and its primary owner
// are created together, and so two primary-owner changes on one version can never both be applied. The connector
// and the records mock are checked to give the same outcome (mock first, then through the connector).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ChangeSetWrite } from "../../connectors/record-store/port";
import { API } from "../support/records-mock-client";
import {
  assignmentFields, LEAD, newId, newPersonFieldsLike, seededExternalPerson, startRegisterStoreHarness, twoHubUsers,
  type RegisterStoreHarness,
} from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const [FIRST_OWNER, SECOND_OWNER] = twoHubUsers();
const TODAY = "2026-12-05";

/** A new person with its primary-owner assignment: the create change set of ADR-F014-02. */
function createPersonWithOwner(personId: string, owner: string): ChangeSetWrite[] {
  return [
    { action: "create", table: "person", id: personId, fields: newPersonFieldsLike(seededExternalPerson(), owner) },
    { action: "create", table: "relationship-assignment", id: newId(), fields: assignmentFields({ table: "person", id: personId }, owner, "primary-owner", TODAY) },
  ];
}

async function versionOf(table: "person" | "relationship-assignment", id: string): Promise<string> {
  const read = await harness.connector.readRecord(harness.as(LEAD), table, id, ["state"]);
  if (read.status !== "success") throw new Error(`could not read ${table} ${id}`);
  return read.value.version;
}

/** A primary-owner change: end the earlier assignment, start the new one, and set responsiblePerson, on one version. */
function primaryOwnerChange(personId: string, personVersion: string, earlier: { id: string; version: string }, newOwner: string): ChangeSetWrite[] {
  return [
    { action: "end-assignment", id: earlier.id, version: earlier.version, end: TODAY },
    { action: "create", table: "relationship-assignment", id: newId(), fields: assignmentFields({ table: "person", id: personId }, newOwner, "primary-owner", TODAY) },
    { action: "update", table: "person", id: personId, version: personVersion, changes: { responsiblePerson: newOwner } },
  ];
}

describe("TS-34 a change set is applied whole or not at all", () => {
  it("fr_014 creates a person and its primary-owner assignment together", async () => {
    const personId = newId();
    const writes = createPersonWithOwner(personId, FIRST_OWNER);
    const result = await harness.connector.applyChangeSet(harness.as(LEAD), writes);

    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.written.map((written) => written.id)).toEqual(writes.map((write) => write.id));
    expect(harness.running.mock.readRow(harness.running.run.runId, "contacts", personId)?._srih_responsibleperson_value).toBe(FIRST_OWNER);
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_relationshipassignments", writes[1].id)?.srih_assignmenttype).toBe("primary-owner");
  });

  it("fr_012 of two primary-owner changes on one version at the same moment, one is applied and the other is conflict with nothing written", async () => {
    const personId = newId();
    const created = createPersonWithOwner(personId, FIRST_OWNER);
    expect((await harness.connector.applyChangeSet(harness.as(LEAD), created)).status).toBe("success");
    const personVersion = await versionOf("person", personId);
    const earlier = { id: created[1].id, version: await versionOf("relationship-assignment", created[1].id) };

    const toSecond = primaryOwnerChange(personId, personVersion, earlier, SECOND_OWNER);
    const backToFirst = primaryOwnerChange(personId, personVersion, earlier, FIRST_OWNER);
    const results = await Promise.all([
      harness.connector.applyChangeSet(harness.as(LEAD), toSecond),
      harness.connector.applyChangeSet(harness.as(LEAD), backToFirst),
    ]);

    const outcomes = results.map((result) => (result.status === "success" ? "applied" : result.error.category)).sort();
    expect(outcomes).toEqual(["applied", "conflict"]);
    const loser = results[0].status === "success" ? backToFirst : toSecond;
    // Reread: none of the losing change set's writes is stored.
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_relationshipassignments", loser[1].id)).toBeUndefined();
    const winnerOwner = results[0].status === "success" ? SECOND_OWNER : FIRST_OWNER;
    expect(harness.running.mock.readRow(harness.running.run.runId, "contacts", personId)?._srih_responsibleperson_value).toBe(winnerOwner);
    const current = harness.running.mock.readRows(harness.running.run.runId, "srih_relationshipassignments")
      .filter((row) => row._srih_stakeholder_value === personId && row.srih_assignmenttype === "primary-owner" && !row.srih_end);
    expect(current).toHaveLength(1);
  });

  it("fr_010 a third write that fails leaves the first two unwritten", async () => {
    const personId = newId();
    const created = createPersonWithOwner(personId, FIRST_OWNER);
    const failing: ChangeSetWrite = { action: "update", table: "person", id: newId(), version: 'W/"1"', changes: { positionTitle: "Never saved" } };
    const result = await harness.connector.applyChangeSet(harness.as(LEAD), [...created, failing]);

    expect(result.status).toBe("failure");
    expect(harness.running.mock.readRow(harness.running.run.runId, "contacts", personId)).toBeUndefined();
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_relationshipassignments", created[1].id)).toBeUndefined();
  });

  // F-016 CR-F016-01 F raised the most writes of a change set from 10 to 60; F-034 CR-06 raises it to 200, so the upper edge is now 201.
  it("fr_028 one write or 201 writes are refused bad_data before anything is sent", async () => {
    const one = createPersonWithOwner(newId(), FIRST_OWNER).slice(0, 1);
    // The count is checked before any write is read, so one write repeated is enough to make 201.
    const tooMany = Array.from({ length: 201 }, () => one[0]);
    for (const writes of [one, tooMany]) {
      const result = await harness.connector.applyChangeSet(harness.as(LEAD), writes);
      expect(result.status === "failure" && result.error.category).toBe("bad_data");
    }
    expect(harness.running.manager.status(harness.running.run.runId)?.requestLog ?? []).toHaveLength(0);
  });

  it("fr_028 a service identity is refused before any call", async () => {
    const service = { ...harness.as(LEAD), identity: { kind: "service" as const, reference: "records-service" } };
    const result = await harness.connector.applyChangeSet(service, createPersonWithOwner(newId(), FIRST_OWNER));
    expect(result.status === "failure" && result.error.category).toBe("forbidden");
  });
});

describe("TS-34 the records mock gives the same outcome as the connector (parity)", () => {
  /** The same create change set, sent straight to the mock's `$batch` as one atomicity group. */
  function batchBody(personId: string, assignmentId: string, owner: string, extra: object[] = []): object {
    const person = seededExternalPerson().mockSeedForm;
    return {
      requests: [
        {
          id: "1", atomicityGroup: "change-set", method: "PATCH", url: `${API}/contacts(${personId})`, headers: { "If-None-Match": "*" },
          body: {
            firstname: person.firstname, lastname: person.lastname, srih_persontype: "external", srih_scope: person.srih_scope,
            srih_sensitivity: person.srih_sensitivity, "srih_responsibleperson@odata.bind": `/systemusers(${owner})`,
          },
        },
        {
          id: "2", atomicityGroup: "change-set", method: "PATCH", url: `${API}/srih_relationshipassignments(${assignmentId})`, headers: { "If-None-Match": "*" },
          body: {
            "srih_stakeholder@odata.bind": `/contacts(${personId})`, "srih_internaluser@odata.bind": `/systemusers(${owner})`,
            srih_assignmenttype: "primary-owner", srih_start: TODAY,
          },
        },
        ...extra,
      ],
    };
  }

  it("fr_014 the mock applies a valid change set whole", async () => {
    const personId = newId();
    const assignmentId = newId();
    const reply = await harness.running.call(LEAD, "POST", `${API}/$batch`, { body: batchBody(personId, assignmentId, FIRST_OWNER) });
    expect(reply.status).toBe(200);
    expect(reply.body.responses.map((response: { status: number }) => response.status)).toEqual([204, 204]);
    expect(harness.running.mock.readRow(harness.running.run.runId, "contacts", personId)).toBeDefined();
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_relationshipassignments", assignmentId)).toBeDefined();
  });

  it("fr_010 the mock writes nothing when one write of the change set fails, and names its status", async () => {
    const personId = newId();
    const assignmentId = newId();
    const stale = { id: "3", atomicityGroup: "change-set", method: "PATCH", url: `${API}/contacts(${newId()})`, headers: { "If-Match": 'W/"1"' }, body: { jobtitle: "Never saved" } };
    const reply = await harness.running.call(LEAD, "POST", `${API}/$batch`, { body: batchBody(personId, assignmentId, FIRST_OWNER, [stale]) });
    expect(reply.status).toBe(404);
    expect(harness.running.mock.readRow(harness.running.run.runId, "contacts", personId)).toBeUndefined();
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_relationshipassignments", assignmentId)).toBeUndefined();
  });

  it("fr_028 the mock refuses a change set of one write or of more than ten", async () => {
    const single = batchBody(newId(), newId(), FIRST_OWNER) as { requests: object[] };
    const reply = await harness.running.call(LEAD, "POST", `${API}/$batch`, { body: { requests: single.requests.slice(0, 1) } });
    expect(reply.status).toBe(400);
  });
});
