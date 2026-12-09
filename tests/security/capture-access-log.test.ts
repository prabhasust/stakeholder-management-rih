// A request that returns a restricted or ring-fenced capture record writes one access-log entry, and returns nothing
// when the entry cannot be written (TS-29; FR-045, FS-ACC-08). The first part tests the one function every capture
// read goes through; the second part walks the doors with the seeded case and goes green as each door is built.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TableName } from "../../packages/canonical-model/types";
import { asOneCaptureRead } from "../../services/bff/src/capture/capture-logging";
import { ownItems, ownRateRecords } from "../../services/bff/src/capture/capture-records";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureCase } from "../support/capture-answer-key";
import { engagerOf, readerAs } from "../support/capture-reader";
import { captureSample } from "../support/capture-samples";
import { ok } from "../support/records-model-fixtures";
import { isArchived, seedTable, userMayOpen } from "../support/register-doors";
import { startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

const RESTRICTED_OWNER = engagerOf("network", "restricted");
/** Retail-facing is the ring-fenced scope of the seeded settings. */
const FENCED_OWNER = engagerOf("retail-facing", "sensitive");

describe("TS-29 capture reads that must be logged", () => {
  let harness: RegisterStoreHarness;
  const made: Record<string, string[]> = {};
  beforeAll(async () => {
    harness = await startRegisterStoreHarness();
    for (const [user, labels] of [
      [RESTRICTED_OWNER, { scope: "network", sensitivity: "restricted" }],
      [FENCED_OWNER, { scope: "retail-facing", sensitivity: "general" }],
    ] as const) {
      const item = ok(await harness.connector.createRecord(harness.as(user.hubUserId), "capture-item" as TableName,
        { ...captureSample["capture-item"](user.hubUserId), ...labels }));
      const rate = ok(await harness.connector.createRecord(harness.as(user.hubUserId), "capture-rate" as TableName,
        { ...captureSample["capture-rate"](user.hubUserId), ...labels }));
      made[user.hubUserId] = [item.id, rate.id];
    }
  });
  afterAll(async () => { await harness.close(); });

  const logRows = (requestId: string) => harness.running.mock.readRows(harness.running.run.runId, "srih_accesslogentries")
    .filter((row) => row.srih_requestid === requestId);
  const setLogWritable = (writable: boolean) =>
    harness.running.mock.setWritable(harness.running.run.runId, "srih_accesslogentries", writable);

  /** Two reads in one request, as a door that returns more than one kind of capture record makes them. */
  async function readBoth(user: typeof RESTRICTED_OWNER) {
    const reader = readerAs(harness, user);
    const reply = await asOneCaptureRead(reader, "captureInbox", async () => {
      const items = await ownItems(reader.request);
      const rates = await ownRateRecords(reader.request);
      return { status: "success" as const, rows: [...ok(items).records, ...ok(rates).records] };
    }, () => true);
    return { reply, requestId: reader.request.caller.requestId };
  }

  it.each([["restricted", RESTRICTED_OWNER], ["ring-fenced", FENCED_OWNER]] as const)(
    "fr_045 one request returning %s records writes one entry naming them", async (_name, user) => {
      const { reply, requestId } = await readBoth(user);
      expect(reply.status).toBe("success");
      expect(logRows(requestId)).toHaveLength(1);
      for (const id of made[user.hubUserId]) expect(String(logRows(requestId)[0].srih_recordids)).toContain(id);
    });

  // F-006 may hold the entry of a general read and still answer; FR-045 does not allow that for capture.
  it.each([["restricted", RESTRICTED_OWNER], ["ring-fenced general", FENCED_OWNER]] as const)(
    "fr_045 with the log down, %s records are not returned", async (_name, user) => {
      setLogWritable(false);
      const { reply } = await readBoth(user);
      setLogWritable(true);
      expect(reply).toMatchObject({ status: "failure", error: { category: "log_unavailable" } });
      expect(JSON.stringify(reply)).not.toContain(made[user.hubUserId][0]);
    });
});

describe("TS-29 each capture read door (CAP-C31)", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  /**
   * The seeded owner of restricted or ring-fenced capture records. A matching run reads only for an opted-in user, which
   * the case's second owner is and its first is not.
   */
  const ownerId = (at: number) =>
    captureCase("CAP-C31-restricted-or-ring-fenced-items").users.filter((candidate) => candidate.itemExpected)[at].userId;
  /** The capture rate reads rate records, which CAP-C31's owners have none of: this user's are seeded ring-fenced. */
  const rateOwnerId = () => captureCase("CAP-C34-capture-history-for-rate").users[0].userId;
  const owner = (door: string) => system.tokenFor(
    door === "the capture rate" ? rateOwnerId() : ownerId(door === "a matching run" ? 1 : 0),
  );

  /** A run also moves its read point, which is logged as a change; every other door only reads. */
  const entriesOf = (door: string, requestId: string) => system.records.accessLogRows()
    .filter((row) => row.srih_requestid === requestId && (door !== "a matching run" || row.srih_action === "read"));

  /**
   * A seeded interaction the owner may open that must be logged (restricted, or in the ring-fenced team). The attachment
   * status answers 404 for any other id.
   */
  function loggedInteractionOf(userId: string): string {
    const found = seedTable("srih_interactions").find((row) => !isArchived(row) && userMayOpen(userId, row)
      && row.row.srih_removal === undefined && (row.record.sensitivity === "restricted" || row.record.scope === "retail-facing"));
    if (!found) throw new Error(`The seed holds no logged interaction for ${userId}.`);
    return found.id;
  }

  const DOORS: ReadonlyArray<[string, string, (itemId: string) => string]> = [
    ["the inbox", "GET", () => "/items"],
    ["the review", "POST", (itemId) => `/items/${itemId}/review`],
    ["the count", "GET", () => "/items/count"],
    ["a matching run", "POST", () => "/calendar-matching/runs"],
    ["the capture rate", "GET", () => "/rate"],
    ["the attachment status", "GET", () => `/interactions/${loggedInteractionOf(ownerId(0))}/attachment-status`],
  ];

  /** The matching run takes a key; the read doors ignore the header. */
  const newKey = () => ({ headers: { "idempotency-key": randomUUID() } });

  it.each(DOORS)("fr_045 %s writes one entry, and answers 503 with nothing when it cannot", async (name, method, path) => {
    const token = await owner(name);
    const items = await callBackend(system, token, "GET", "/api/v1/capture/items");
    const itemId = String(items.body?.items?.[0]?.id);
    const reply = await callBackend(system, token, method, `/api/v1/capture${path(itemId)}`, newKey());
    expect(reply.status).toBe(200);
    expect(entriesOf(name, reply.requestId)).toHaveLength(1);
    system.records.setAccessLogWritable(false);
    const refused = await callBackend(system, token, method, `/api/v1/capture${path(itemId)}`, newKey());
    system.records.setAccessLogWritable(true);
    expect(refused.status).toBe(503);
    expect(refused.body).toMatchObject({ type: "urn:srih:problem:log_unavailable" });
  });
});
