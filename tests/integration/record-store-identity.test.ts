// The connector acts as the signed-in user, through the BFF records gateway (T-ID-02, T-ID-03; FR-001, FR-004, FR-029, SIM-CON-06).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { hidesDraftInteraction } from "../../mocks/record-store/role-rights-copy";
import { expectedViewers, isFaultFixture, loadRecordsSeed } from "../support/records-fixtures";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

const userOf = (personaId: string) => ({ reference: personaId, token: harness.running.run.tokens[personaId] });
const gateway = () => createRecordsGateway(harness.connector);
// The two fault fixtures are not records: the mock holds them apart and uses them only in a fault mode.
const seededInteractions = loadRecordsSeed().records
  .filter((record) => !isFaultFixture(record))
  .filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions");

async function listAllIds(personaId: string): Promise<string[]> {
  const bound = gateway().forUser(userOf(personaId), "11111111-1111-4111-8111-111111111111");
  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await bound.listRecords("interaction", { fields: ["subject"], pageSize: 100, cursor });
    if (page.status !== "success") throw new Error(`list failed: ${page.error.category}`);
    ids.push(...page.value.records.map((record) => record.id as string));
    cursor = page.value.nextCursor;
  } while (cursor);
  return ids;
}

describe("T-ID-02 each seeded user gets exactly the rows they may see", () => {
  it.each(["SEED-USER-001", "SEED-USER-003", "SEED-USER-004", "SEED-USER-006"])("lists for %s the interactions the access rule allows", async (personaId) => {
    const userId = resolveSeededUserId(personaId)!;
    const expected = seededInteractions
      .filter((record) => expectedViewers(record).includes(userId))
      // F-016 CR-F016-02 A: the pack's viewer lists ignore drafts; another user's draft is not listed (RS-20).
      .filter((record) => !hidesDraftInteraction(record.mockSeedForm.srih_status, record.mockSeedForm._srih_responsibleperson_value, userId))
      // F-016 (pack 2.8.0): a removed interaction (`statecode` 1) is not in the default list.
      .filter((record) => record.mockSeedForm.statecode !== 1)
      .map((record) => record.mockSeedForm.srih_interactionid as string)
      .sort();
    expect((await listAllIds(personaId)).sort()).toEqual(expected);
  });

  it("gives two users different lists of the same table", async () => {
    const network = await listAllIds("SEED-USER-001");
    const retail = await listAllIds("SEED-USER-003");
    expect(network.length).toBeGreaterThan(0);
    expect(retail.length).toBeGreaterThan(0);
    expect(network.some((id) => !retail.includes(id))).toBe(true);
  });
});

describe("T-ID-02 an unaccepted token gives unauthorised and no data", () => {
  it("refuses a token the mock did not issue", async () => {
    const bound = gateway().forUser({ reference: "SEED-USER-001", token: "test-only-expired" }, "22222222-2222-4222-8222-222222222222");
    const result = await bound.listRecords("interaction", { fields: ["subject"] });
    expect(result.status).toBe("failure");
    expect(result.status === "failure" && result.error.category).toBe("unauthorised");
    expect(JSON.stringify(result)).not.toContain("srih_");
  });
});

describe("T-ID-03 no decision is cached", () => {
  it("judges a lowered clearance on the next call", async () => {
    const restricted = seededInteractions.find((record) => record.sensitivity === "restricted" && record.scope === "network")!;
    const id = restricted.mockSeedForm.srih_interactionid as string;
    const bound = gateway().forUser(userOf("SEED-USER-002"), "33333333-3333-4333-8333-333333333333");

    const before = await bound.readRecord("interaction", id, ["subject"]);
    expect(before.status).toBe("success");

    harness.running.mock.changeUserAccess(harness.running.run.runId, "SEED-USER-002", { clearance: "general" });
    const after = await bound.readRecord("interaction", id, ["subject"]);
    expect(after.status === "failure" && after.error.category).toBe("not_found");

    harness.running.mock.resetRun(harness.running.run.runId);
  });
});
