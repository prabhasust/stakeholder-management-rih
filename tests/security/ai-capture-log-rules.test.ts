// F-020 T005 (TS T-LOG-05, T-LOG-06, T-LOG-07, T-LOG-10, T-LOG-11; FR-015, FR-016, FR-017, NFR-SEC-D03, SIM-MCK-16):
// rule RS-24 of the records mock, the AI Suggestion log. Written first: it fails until T008 builds the rule.
//   (a) a user token (U1, the hub administrator, a compliance reviewer) cannot create, change or delete a log row;
//   (b) the log writer changes a row's outcome once; a second update is 409 `outcome_recorded` and nothing changes;
//   (c) the writer's `targetRecord` is accepted only for a record this confirm made, else 403
//       `target_not_from_this_confirm` and `action` stays null;
//   (d) the writer deletes nothing, writes no other table and reads no business record;
//   (e) each refused write raises exactly one security event (row id, rule id, time, no value); an accepted write none.
// The mock is called directly, never through CON-08, so a connector bug cannot hide a rule bug (the writer's connector
// side is T035). A copy of the rule: early warning only (NFR-INT-11); the real store's check is T-SBX-03.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resolveSeededUserId, seededUsers } from "../../data/synthetic/seeded-users";
import { API } from "../support/records-mock-client";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { captureSample } from "../support/capture-samples";
import { LEAD, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

const TABLE = "srih_aisuggestions";
const OWNER = resolveSeededUserId(LEAD) as string;
const NO_TEXT = /accepted|edited|synthetic|suggested/i;

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const run = () => harness.running.run;
const mock = () => harness.running.mock;
const writerToken = () => (run() as unknown as { aiLogWriterToken: string }).aiLogWriterToken;
const events = () => (mock() as unknown as { securityEvents(runId: string): Array<Record<string, unknown>> }).securityEvents(run().runId);
const rowOf = (id: string) => mock().readRow(run().runId, TABLE, id);

const userWithRole = (pattern: RegExp): string => {
  const found = seededUsers().find((user) => user.roles.some((role) => pattern.test(role)));
  if (!found) throw new Error(`The identity seed holds no user with a role matching ${pattern}.`);
  return found.hubUserId;
};

/** A capture item of U1 that is already confirmed: it made one interaction, one commitment from it, and nothing else. */
async function confirmedItem(): Promise<{ itemId: string; interactionId: string; commitmentId: string; otherCommitmentId: string }> {
  const lead = harness.as(LEAD);
  const item = ok(await harness.connector.createRecord(lead, "capture-item", captureSample["capture-item"](OWNER)));
  const interaction = ok(await harness.connector.createRecord(lead, "interaction", sample.interaction({ responsiblePerson: OWNER })));
  const commitment = ok(await harness.connector.createRecord(lead, "commitment", sample.commitment({ sourceInteraction: interaction.id })));
  // A commitment of no confirm: it was made by the user on its own, with no source interaction.
  const other = ok(await harness.connector.createRecord(lead, "commitment", sample.commitment()));
  ok(await harness.connector.updateRecord(lead, "capture-item", item.id, item.version, { status: "confirmed", interaction: interaction.id }));
  return { itemId: item.id, interactionId: interaction.id, commitmentId: commitment.id, otherCommitmentId: other.id };
}

const logBody = (itemId: string, overrides: Record<string, unknown> = {}) => ({
  srih_targetrecord: `capture-item:${itemId}`, srih_field: "summary", srih_suggestedvalue: "Synthetic suggestion",
  srih_sources: "{}", srih_time: "2026-12-01T01:00:00.000Z", "srih_user@odata.bind": `/systemusers(${OWNER})`, ...overrides,
});

const asWriter = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  harness.running.call(undefined, method, path, { credential: writerToken(), body, headers });

/** The writer creates one log row, as the confirm's first phase would. */
async function writerCreates(itemId: string, id = randomUUID()): Promise<string> {
  const reply = await asWriter("PATCH", `${API}/${TABLE}(${id})`, logBody(itemId), { "If-None-Match": "*" });
  expect(reply.status, JSON.stringify(reply.body)).toBe(204);
  return id;
}

describe("T-LOG-06 (a): a user token never writes the log, whatever the role", () => {
  const users = (): Array<[string, string]> => [
    ["U1, the item's owner", LEAD], ["U6, the hub administrator", userWithRole(/hub_admin/)], ["a compliance reviewer", userWithRole(/compliance/)],
  ];

  it.each([0, 1, 2])("create, change and delete are 403 for user %#, and the row is unchanged", async (position) => {
    const [, user] = users()[position];
    const { itemId } = await confirmedItem();
    const existing = await writerCreates(itemId);
    const before = { ...rowOf(existing) };
    const count = mock().rowCount(run().runId, TABLE);

    const create = await harness.running.call(user, "PATCH", `${API}/${TABLE}(${randomUUID()})`, { body: logBody(itemId), headers: { "If-None-Match": "*" } });
    const change = await harness.running.call(user, "PATCH", `${API}/${TABLE}(${existing})`, { body: { srih_action: "accepted" } });
    const removal = await harness.running.call(user, "DELETE", `${API}/${TABLE}(${existing})`);

    expect([create.status, change.status, removal.status]).toEqual([403, 403, 403]);
    expect(mock().rowCount(run().runId, TABLE)).toBe(count);
    expect(rowOf(existing)).toEqual(before);
  });
});

describe("T-LOG-05 (b): the writer sets an outcome once", () => {
  it("a second outcome update is 409 outcome_recorded, and the row is unchanged", async () => {
    const { itemId } = await confirmedItem();
    const id = await writerCreates(itemId);
    const first = await asWriter("PATCH", `${API}/${TABLE}(${id})`, { srih_action: "rejected" });
    expect(first.status).toBe(204);
    const after = { ...rowOf(id) };

    const second = await asWriter("PATCH", `${API}/${TABLE}(${id})`, { srih_action: "accepted" });
    expect(second.status).toBe(409);
    expect(JSON.stringify(second.body)).toContain("outcome_recorded");
    expect(rowOf(id)).toEqual(after);
  });

  it("the writer's create starts with no outcome, and keeps the item's scope and level", async () => {
    const { itemId } = await confirmedItem();
    const id = await writerCreates(itemId);
    expect(rowOf(id)).toMatchObject({ srih_action: null, srih_scope: expect.anything(), srih_sensitivity: expect.anything() });
  });
});

describe("T-LOG-10 (c): the writer re-targets a row only to a record this confirm made", () => {
  async function retarget(id: string, target: string) {
    return asWriter("PATCH", `${API}/${TABLE}(${id})`, { srih_action: "accepted", srih_targetrecord: target });
  }

  it.each(["interaction", "commitment"])("a %s of the same confirm is accepted", async (kind) => {
    const made = await confirmedItem();
    const id = await writerCreates(made.itemId);
    const target = kind === "interaction" ? `interaction:${made.interactionId}` : `commitment:${made.commitmentId}`;
    const reply = await retarget(id, target);
    expect(reply.status, JSON.stringify(reply.body)).toBe(204);
    expect(rowOf(id)).toMatchObject({ srih_action: "accepted", srih_targetrecord: target });
    expect(events()).toHaveLength(0);
  });

  it.each([
    ["a record of another confirm", async () => `commitment:${(await confirmedItem()).commitmentId}`],
    ["an existing record this confirm did not make", async (made: Awaited<ReturnType<typeof confirmedItem>>) => `commitment:${made.otherCommitmentId}`],
    ["an id that does not exist", async () => `commitment:${randomUUID()}`],
  ])("%s is 403 target_not_from_this_confirm, with the outcome still empty", async (_name, target) => {
    const made = await confirmedItem();
    const id = await writerCreates(made.itemId);
    const reply = await retarget(id, await target(made));
    expect(reply.status).toBe(403);
    expect(JSON.stringify(reply.body)).toContain("target_not_from_this_confirm");
    expect(rowOf(id)).toMatchObject({ srih_action: null, srih_targetrecord: `capture-item:${made.itemId}` });
  });
});

describe("T-LOG-06 and T-LOG-07 (d): what the writer may not do", () => {
  it("a delete by the writer is refused and the row stays", async () => {
    const { itemId } = await confirmedItem();
    const id = await writerCreates(itemId);
    const reply = await asWriter("DELETE", `${API}/${TABLE}(${id})`);
    expect(reply.status).toBe(403);
    expect(rowOf(id)).toBeDefined();
  });

  it("any column but the outcome, the target and the emptied values is refused", async () => {
    const { itemId } = await confirmedItem();
    const id = await writerCreates(itemId);
    const reply = await asWriter("PATCH", `${API}/${TABLE}(${id})`, { srih_action: "accepted", srih_field: "other" });
    expect(reply.status).toBe(403);
    expect(rowOf(id)).toMatchObject({ srih_action: null, srih_field: "summary" });
  });

  it("emptying the value and the sources is allowed only with the outcome rejected", async () => {
    const { itemId } = await confirmedItem();
    const first = await writerCreates(itemId);
    const second = await writerCreates(itemId);
    const refused = await asWriter("PATCH", `${API}/${TABLE}(${first})`, { srih_action: "accepted", srih_suggestedvalue: "", srih_sources: "" });
    const allowed = await asWriter("PATCH", `${API}/${TABLE}(${second})`, { srih_action: "rejected", srih_suggestedvalue: "", srih_sources: "" });
    expect(refused.status).toBe(403);
    expect(allowed.status).toBe(204);
    expect(rowOf(second)).toMatchObject({ srih_suggestedvalue: "", srih_sources: "" });
  });

  it("a write to any other table is refused and creates nothing", async () => {
    const before = mock().rowCount(run().runId, "srih_captureitems");
    const reply = await asWriter("PATCH", `${API}/srih_captureitems(${randomUUID()})`, captureSampleBody(), { "If-None-Match": "*" });
    expect(reply.status).toBe(403);
    expect(mock().rowCount(run().runId, "srih_captureitems")).toBe(before);
  });

  it.each([
    ["a list of interactions", `${API}/srih_interactions`],
    ["a capture item", `${API}/srih_captureitems`],
    ["a commitment", `${API}/srih_commitments`],
    ["the log itself", `${API}/${TABLE}`],
  ])("a read of %s is refused with no row in the reply", async (_name, path) => {
    await confirmedItem();
    const reply = await asWriter("GET", path);
    expect(reply.status).toBe(403);
    expect(JSON.stringify(reply.body)).not.toContain('"value"');
  });
});

describe("T-LOG-11 (e): one security event for each refused write, none for an accepted one", () => {
  it("an accepted create and an accepted outcome raise none", async () => {
    const { itemId } = await confirmedItem();
    const id = await writerCreates(itemId);
    await asWriter("PATCH", `${API}/${TABLE}(${id})`, { srih_action: "rejected" });
    expect(events()).toHaveLength(0);
  });

  it("each refused write by the writer raises exactly one, holding the row id, the rule id and the time", async () => {
    const made = await confirmedItem();
    const id = await writerCreates(made.itemId);
    await asWriter("PATCH", `${API}/${TABLE}(${id})`, { srih_action: "accepted", srih_targetrecord: `commitment:${made.otherCommitmentId}` });
    expect(events()).toHaveLength(1);
    await asWriter("DELETE", `${API}/${TABLE}(${id})`);
    expect(events()).toHaveLength(2);
    await asWriter("PATCH", `${API}/${TABLE}(${id})`, { srih_action: "rejected" });
    await asWriter("PATCH", `${API}/${TABLE}(${id})`, { srih_action: "rejected" });
    expect(events()).toHaveLength(3);
    await asWriter("PATCH", `${API}/srih_captureitems(${randomUUID()})`, captureSampleBody(), { "If-None-Match": "*" });
    expect(events()).toHaveLength(4);

    for (const event of events()) {
      expect(Object.keys(event).sort()).toEqual(["rowId", "ruleId", "time"]);
      expect(String(event.ruleId)).toMatch(/^RS-24[a-e]$/);
      expect(Number.isNaN(Date.parse(String(event.time)))).toBe(false);
      expect(JSON.stringify(event)).not.toMatch(NO_TEXT);
    }
    expect(events()[0]).toMatchObject({ rowId: id, ruleId: "RS-24b" });
    expect(events()[1]).toMatchObject({ rowId: id, ruleId: "RS-24c" });
  });

  it("each refused user-token write raises exactly one", async () => {
    const { itemId } = await confirmedItem();
    const id = await writerCreates(itemId);
    const user = userWithRole(/hub_admin/);
    await harness.running.call(user, "PATCH", `${API}/${TABLE}(${randomUUID()})`, { body: logBody(itemId), headers: { "If-None-Match": "*" } });
    await harness.running.call(user, "PATCH", `${API}/${TABLE}(${id})`, { body: { srih_action: "accepted" } });
    await harness.running.call(user, "DELETE", `${API}/${TABLE}(${id})`);
    expect(events().map((event) => event.ruleId)).toEqual(["RS-24a", "RS-24a", "RS-24a"]);
  });
});

function captureSampleBody() {
  return { srih_sourcetype: "email", srih_status: "new", srih_scope: "network", srih_sensitivity: "general" };
}
