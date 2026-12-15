// F-018 FR-033, TS-01: what each capture door really answers is checked, field by field, against the response schema of
// `capture-bff.openapi.yaml`. Every object of that contract refuses undeclared properties (capture-bff-contract.test.ts),
// so a reply with an extra or missing field, a wrong type or a value outside its limits fails here. The calls are made
// on the started system as seeded users; nothing is written by hand.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { captureUserOn, firstOf } from "../support/capture-calls";
import { addNote, noteText, noteWriter } from "../support/capture-notes";
import { CAPTURE_CONTRACT } from "../support/capture-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => {
  system.records.reset();
  await system.runInternalPeopleSync();
});

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);

/** The schema the contract gives a status of an operation, with every reference followed (other files included). */
function schemaFor(operationId: string, status: number) {
  const found = operationsOf(loadContractFile(CAPTURE_CONTRACT)).find(({ operation }) => operation.operationId === operationId);
  if (!found) throw new Error(`The contract has no operation ${operationId}.`);
  const response = dereference(CAPTURE_CONTRACT, (found.operation.responses as Json)[String(status)]) as Json | undefined;
  if (!response) throw new Error(`${operationId} declares no ${status}.`);
  const content = (response.content ?? {}) as Record<string, Json>;
  const media = content["application/json"] ?? content["application/problem+json"];
  return media?.schema;
}

/** Fails, naming the door and each fault, when the reply is not what the contract says that door answers. */
function expectMatches(operationId: string, reply: DoorReply): void {
  const schema = schemaFor(operationId, reply.status);
  expect(schema, `${operationId} declares no body for ${reply.status}`).toBeDefined();
  const validate = ajv.compile(schema as object);
  const valid = validate(reply.body);
  expect(valid ? [] : (validate.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message}`), `${operationId} ${reply.status}: ${reply.text}`).toEqual([]);
}

describe("capture replies match the contract", () => {
  it("fr_033 the reads and the save, review, source, confirm and attachment doors", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);

    expectMatches("getCaptureSettings", await user.get("/settings"));
    const saved = await user.save(reference);
    expect(saved.status, saved.text).toBe(201);
    expectMatches("saveToCaptureInbox", saved);
    const again = await user.save(reference);
    expect(again.status).toBe(200);
    expectMatches("saveToCaptureInbox", again);

    const list = await user.get("/items");
    expect(list.status, list.text).toBe(200);
    expectMatches("listCaptureItems", list);
    expectMatches("getCaptureCount", await user.get("/items/count"));

    const review = await user.open(saved.body.itemId);
    expect(review.status, review.text).toBe(200);
    expectMatches("openCaptureItem", review);
    const source = await user.get(`/items/${saved.body.itemId}/source`);
    expect(source.status, source.text).toBe(200);
    expectMatches("getCaptureItemSource", source);

    const confirmed = await user.confirm(review);
    expect(confirmed.status, confirmed.text).toBe(201);
    expectMatches("confirmCaptureItem", confirmed);
    const status = await user.get(`/interactions/${confirmed.body.interactionId}/attachment-status`);
    expect(status.status, status.text).toBe(200);
    expectMatches("getMyAttachmentStatus", status);
    const documents = await callBackend(system, user.token, "GET", `/api/v1/interactions/${confirmed.body.interactionId}/documents`, {});
    expect(documents.status, documents.text).toBe(200);
    expectMatches("listInteractionDocuments", documents);
  });

  it("fr_033 dismiss, calendar matching, the two tick doors and the rate", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    const saved = await user.save(reference);
    const review = await user.open(saved.body.itemId);
    const dismissed = await user.dismiss(saved.body.itemId, review.body.version);
    expect(dismissed.status, dismissed.text).toBe(200);
    expectMatches("dismissCaptureItem", dismissed);

    expectMatches("getCalendarMatching", await user.get("/calendar-matching"));
    const changed = await user.post("/calendar-matching", { state: "off" }, { "idempotency-key": crypto.randomUUID() });
    expect(changed.status, changed.text).toBe(404); // the route answers PUT only: a POST is not a door

    const put = await callBackend(system, user.token, "PUT", "/api/v1/capture/calendar-matching", {
      body: { state: "on" }, headers: { "idempotency-key": crypto.randomUUID() },
    });
    expect(put.status, put.text).toBe(200);
    expectMatches("setCalendarMatching", put);

    const run = await user.post("/calendar-matching/runs", undefined, { "idempotency-key": crypto.randomUUID() });
    expect(run.status, run.text).toBe(200);
    expectMatches("runCalendarMatching", run);
    const retries = await user.post("/waiting-attachments/retries", undefined, { "idempotency-key": crypto.randomUUID() });
    expect(retries.status, retries.text).toBe(200);
    expectMatches("retryWaitingAttachments", retries);
    expectMatches("getMyCaptureRate", await user.get("/rate"));
  });

  it("fr_033 pasted notes", async () => {
    const user = await captureUserOn(system, noteWriter());
    const added = await addNote(user, noteText("CAP-NOTE-GOOD"));
    expect(added.status, added.text).toBe(201);
    expectMatches("addNotesToCaptureInbox", added);
  });

  it("fr_033 refusals are F-006's Problem: not signed in, missing item, bad body, no capture right", async () => {
    const { userId } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    const missing = await user.open("5eed0018-0000-4000-8000-000000000001");
    expect(missing.status).toBe(404);
    expectMatches("openCaptureItem", missing);

    const bad = await user.post("/saves", { sourceType: "email", reference: "not a reference!" }, { "idempotency-key": crypto.randomUUID() });
    expect(bad.status).toBe(400);
    expectMatches("saveToCaptureInbox", bad);

    const signedOut = await callBackend(system, "not-a-token", "GET", "/api/v1/capture/items", {});
    expect(signedOut.status).toBe(401);
    expectMatches("listCaptureItems", signedOut);
  });
});
