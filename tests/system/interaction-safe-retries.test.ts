// F-016 PR gate finding 2 (FR-017, FR-029, SC-005): sending a write again after its outcome was lost is safe. The fault
// is put on the write step alone: the store makes the change, then its reply (or the read that follows) is lost. The
// same request with the same Idempotency-Key then:
// - for a create, a confirm, a removal and a restore, answers with the one change that was made, never a second record;
// - for a change of an interaction, answers "outcome unknown": the hub cannot prove whose change moved the version, so
//   it never says that someone else changed it. The screen then offers Reload.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { WebApiClient } from "../../connectors/record-store/web-api-client";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { creators, interactionWrites, newInteractionBody, storedInteraction, storedLinksOf, storedVersionOf } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { vi.restoreAllMocks(); system.records.setFault("none"); });

/** The writes of an interaction: a change set, or a single create or update of the interaction's own row. */
const isInteractionWrite = (request: { method: string; path: string }) =>
  request.path.endsWith("/$batch") || (request.method === "PATCH" && request.path.includes("/srih_interactions("));

/** The next interaction write reaches the store, and every reply the store gives after it is unreadable. */
function loseWhatFollowsTheNextWrite(): void {
  const send = WebApiClient.prototype.send;
  const spy = vi.spyOn(WebApiClient.prototype, "send").mockImplementation(async function (this: WebApiClient, request) {
    const reply = await send.call(this, request);
    if (isInteractionWrite(request)) {
      system.records.setFault("bad_data");
      spy.mockRestore();
    }
    return reply;
  });
}

/** The next interaction write reaches the store, and its own reply never arrives. */
function loseTheNextWriteReply(): void {
  const send = WebApiClient.prototype.send;
  const spy = vi.spyOn(WebApiClient.prototype, "send").mockImplementation(async function (this: WebApiClient, request) {
    const reply = await send.call(this, request);
    if (!isInteractionWrite(request)) return reply;
    spy.mockRestore();
    throw new Error("The reply was lost.");
  });
}

const owner = () => creators()[0];
const rowsNamed = (subject: string) => system.records.readRows("srih_interactions").filter((row) => row.srih_subject === subject);
const lead = () => seededUsers().find((user) => user.roles.includes("se_lead") && user.scopes.includes("network") && user.scopes.includes("retail-facing"))?.hubUserId
  ?? seededUsers().find((user) => user.roles.includes("se_lead"))!.hubUserId;

async function lostThenSentAgain(lose: () => void, send: () => ReturnType<typeof interactionWrites.create>) {
  lose();
  const first = await send();
  expect(first.status, `the first send must not look like a success: ${first.text}`).toBeGreaterThanOrEqual(500);
  vi.restoreAllMocks();
  system.records.setFault("none");
  return send();
}

describe("FR-017 a create sent again", () => {
  for (const [name, people] of [["with people (a change set)", undefined], ["with no people (a single write)", []]] as const) {
    it(`sc_005 ${name} makes one interaction and answers with it`, async () => {
      const token = await system.tokenFor(owner());
      const body = newInteractionBody(owner(), { subject: `Retry ${randomUUID()}`, ...(people === undefined ? {} : { people }) });
      const key = randomUUID();
      const again = await lostThenSentAgain(loseWhatFollowsTheNextWrite, () => interactionWrites.create(system, token, body, { key }));
      expect(again.status, again.text).toBe(201);
      expect(rowsNamed(String(body.subject))).toHaveLength(1);
      expect(again.body.id).toBe(rowsNamed(String(body.subject))[0].srih_interactionid);
      expect(storedLinksOf(system, String(again.body.id))).toHaveLength(people === undefined ? 2 : 0);
    }, 90_000);
  }

  it("fr_017 another key is another interaction", async () => {
    const token = await system.tokenFor(owner());
    const body = newInteractionBody(owner(), { subject: `Twice ${randomUUID()}` });
    expect((await interactionWrites.create(system, token, body)).status).toBe(201);
    expect((await interactionWrites.create(system, token, body)).status).toBe(201);
    expect(rowsNamed(String(body.subject))).toHaveLength(2);
  }, 60_000);
});

async function newDraft() {
  const token = await system.tokenFor(owner());
  const created = await interactionWrites.create(system, token, newInteractionBody(owner()));
  expect(created.status, created.text).toBe(201);
  return { token, id: String(created.body.id), version: String(created.body.version) };
}

describe("FR-017 a confirm, a change, a removal and a restore sent again", () => {
  it("sc_005 a confirm whose reply was lost answers 200", async () => {
    const { token, id, version } = await newDraft();
    const key = randomUUID();
    const again = await lostThenSentAgain(loseTheNextWriteReply, () => interactionWrites.confirm(system, token, id, { key, version }));
    expect(again.status, again.text).toBe(200);
    expect(storedInteraction(system, id)!.status).toBe("confirmed");
  }, 90_000);

  it("sc_005 a change whose reply was lost is never reported as someone else's change", async () => {
    const { token, id, version } = await newDraft();
    const key = randomUUID();
    const again = await lostThenSentAgain(loseTheNextWriteReply, () => interactionWrites.update(system, token, id, { subject: "Changed once" }, { key, version }));
    // The hub cannot prove whose change moved the version, so it says it could not confirm, not "someone changed this".
    expect([again.status, again.body.type], again.text).toEqual([503, "urn:srih:problem:outcome_unknown"]);
    expect(storedInteraction(system, id)!.subject).toBe("Changed once");
  }, 90_000);

  it("sc_005 a removal and then a restore, each sent again, answer 200", async () => {
    const { token, id, version } = await newDraft();
    expect((await interactionWrites.confirm(system, token, id, { version })).status).toBe(200);
    const leadToken = await system.tokenFor(lead());
    const removeKey = randomUUID();
    const removeVersion = storedVersionOf(system, id);
    const removed = await lostThenSentAgain(loseTheNextWriteReply,
      () => interactionWrites.remove(system, leadToken, id, { removal: "soft-deleted" }, { key: removeKey, version: removeVersion }));
    expect(removed.status, removed.text).toBe(200);

    const restoreKey = randomUUID();
    const restored = await lostThenSentAgain(loseTheNextWriteReply, () => interactionWrites.restore(system, leadToken, id, { key: restoreKey }));
    expect(restored.status, restored.text).toBe(200);
    // And once more, after the reply has been kept.
    expect((await interactionWrites.restore(system, leadToken, id, { key: restoreKey })).status).toBe(200);
    expect(storedInteraction(system, id)!.state).not.toBe("archived");
  }, 120_000);

  it("fr_035 a restore of an interaction that was never removed is still refused", async () => {
    const { token, id, version } = await newDraft();
    expect((await interactionWrites.confirm(system, token, id, { version })).status).toBe(200);
    const reply = await interactionWrites.restore(system, await system.tokenFor(lead()), id);
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "removal"]);
  }, 60_000);
});
