// F-016 T038 (NFR-INT-10, NFR-SEC-D07): the request id a caller sends reaches the records mock's call log and the access
// log on each of the thirteen interaction doors, and the reply names it. One interaction is taken through its whole life
// by one S&E Lead, so every door runs for real.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors } from "../support/interaction-doors";
import { creators, interactionWrites, newInteractionBody, storedVersionOf } from "../support/interaction-writes";
import { registerContractErrors, sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
/**
 * Each reply, and the store calls that carried its request id, taken when the reply is kept. Why at that moment: the records mock
 * keeps only its latest 100 calls, and the doors that write (F-035 adds an activity entry to each) make more calls than before, so
 * by the end of the run the first doors' calls have left the log. What is checked is unchanged: the id reached the store.
 */
const storeCallsOf = new Map<string, number>();
class KeptReplies extends Map<string, DoorReply> {
  override set(door: string, reply: DoorReply): this {
    storeCallsOf.set(door, system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId).length);
    return super.set(door, reply);
  }
}
const replies = new KeptReplies();

beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  const lead = creators().find((id) => seededUsers().some((user) => user.hubUserId === id && user.roles.includes("se_lead")))!;
  const token = await system.tokenFor(lead);
  // Restricted, because an ordinary read of a record writes no access-log entry (F-006 AM-11).
  const body = newInteractionBody(lead, { sensitivity: "restricted" });
  const [external] = body.people as Array<{ person: string }>;
  const subject = { recordType: "person", recordId: external.person };

  replies.set("getTimeline", await interactionDoors.getTimeline(system, token, subject));
  replies.set("getTimelineFilterChoices", await interactionDoors.getFilterChoices(system, token, subject));
  replies.set("listInteractionTypes", await callBackend(system, token, "GET", "/api/v1/interactions/types", {}));
  const documents = await callBackend(system, token, "GET", "/api/v1/interactions/source-documents", {});
  replies.set("listSourceDocuments", documents);
  const [document] = documents.body.documents as Array<{ sourceLink: string }>;
  const created = await interactionWrites.create(system, token, { ...body, source: { sourceType: "document", reference: document.sourceLink } });
  replies.set("createInteraction", created);
  const id = String(created.body.id);
  const version = () => ({ version: storedVersionOf(system, id) });
  replies.set("getInteraction", await interactionWrites.get(system, token, id));
  replies.set("updateInteraction", await interactionWrites.update(system, token, id, { subject: "Request id test meeting" }, version()));
  replies.set("refuseHardDelete", await interactionWrites.hardDelete(system, token, id));
  replies.set("confirmInteraction", await interactionWrites.confirm(system, token, id, version()));
  replies.set("getInteractionSource", await callBackend(system, token, "GET", `/api/v1/interactions/${id}/source`, {}));
  replies.set("removeInteraction", await interactionWrites.remove(system, token, id, { removal: "soft-deleted" }, version()));
  replies.set("listRemovedInteractions", await interactionWrites.listRemoved(system, token, "removal=soft-deleted"));
  replies.set("restoreInteraction", await interactionWrites.restore(system, token, id));
}, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const DOORS: ReadonlyArray<[door: string, status: number]> = [
  ["getTimeline", 200], ["getTimelineFilterChoices", 200], ["listSourceDocuments", 200], ["createInteraction", 201],
  ["getInteraction", 200], ["updateInteraction", 200], ["refuseHardDelete", 403], ["confirmInteraction", 200],
  ["getInteractionSource", 200], ["removeInteraction", 200], ["listRemovedInteractions", 200], ["restoreInteraction", 200],
  ["listInteractionTypes", 200],
];

/** The document list and the type list read no hub record, so an allowed call logs nothing; their refusals are checked below. */
const LOGS_ONLY_REFUSALS = ["listSourceDocuments", "listInteractionTypes"];

const accessLogOf = (reply: DoorReply) => system.records.readRows("srih_accesslogentries").filter((row) => row.srih_requestid === reply.requestId);

// Every interaction write answers F-014's WriteResult, which refuses a property it does not declare.
describe("the interaction write replies match the contract", () => {
  it.each(["createInteraction", "updateInteraction", "confirmInteraction", "removeInteraction", "restoreInteraction"])("fr_029 %s answers a WriteResult and nothing more", (door) => {
    const reply = replies.get(door)!;
    expect(registerContractErrors("WriteResult", reply.body), reply.text).toEqual([]);
    expect(registerContractErrors("WriteResult", { ...(reply.body as object), undeclared: true })).not.toEqual([]);
  });
});

describe("the request id on every interaction door (NFR-INT-10)", () => {
  it.each(DOORS)("nfr_int_10 %s: the reply, the store's call log and the access log carry the caller's id", (door, status) => {
    const reply = replies.get(door)!;
    expect(reply.status, reply.text).toBe(status);
    expect(reply.headers["x-request-id"]).toBe(reply.requestId);
    expect(storeCallsOf.get(door), "store calls with this id").toBeGreaterThan(0);
    if (!LOGS_ONLY_REFUSALS.includes(door)) expect(accessLogOf(reply), "access log entries with this id").not.toEqual([]);
  });

  it("nfr_int_10 listInteractionTypes: a refusal is logged with the caller's id", async () => {
    const withoutRole = seededUsers().find((user) => user.roles.length === 0)!;
    const refused = await callBackend(system, await system.tokenFor(withoutRole.hubUserId), "GET", "/api/v1/interactions/types", {});
    expect(refused.status, refused.text).toBe(403);
    expect(accessLogOf(refused), "access log entries with this id").not.toEqual([]);
  });

  it("nfr_int_10 listSourceDocuments: the documents service gets the caller's id, and a refusal is logged with it", async () => {
    const listed = replies.get("listSourceDocuments")!;
    expect(system.documents.requestLog().map((entry) => entry.requestId)).toContain(listed.requestId);
    const withoutRole = seededUsers().find((user) => user.roles.length === 0)!;
    const refused = await callBackend(system, await system.tokenFor(withoutRole.hubUserId), "GET", "/api/v1/interactions/source-documents", {});
    expect(refused.status, refused.text).toBe(403);
    expect(accessLogOf(refused), "access log entries with this id").not.toEqual([]);
  });
});
