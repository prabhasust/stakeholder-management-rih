// F-045 T086 (T-DCF-01; NFR-003, NFR-INT-08, SIM-MCK-10, US4-8): across a full run of the watch (the read, a receipt record and refresh, a list, an accepted
// suggestion, a rejected one and a link by hand), what reached the feeds mock and the portal mock holds only the declared names: the parameters `org`, `since`,
// `status` and `limit`, the one receipt identifier in a receipt's path, and no body. No person name and no hub record id is ever sent. The mocks' logs keep names, so
// the check is on names, on the paths, and on the absence of a hub id shape anywhere in a logged entry. The F-037 filter is what holds this; it is not rebuilt here.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SourceLogEntry } from "../../mocks/shared/public-source-http";
import { hubIdOfPackItem, seededRoleIds } from "../helpers/policy-watch-pack-ids";
import { B4_RECEIPT, B4_SOURCE_ITEM, startReceiptBench, type ReceiptBench } from "../helpers/policy-watch-receipt-bench";

/** Only these leave (the watch reads with `since`, so `changedSince`, which F-037 also declares, is not among them). */
const WATCH_PARAMETERS = ["org", "since", "status", "limit"];
const DECLARED_HEADERS = ["host", "connection", "authorization", "x-request-id", "accept"];
/** The paths of the two ports the watch uses; a receipt's id is in the path and nowhere else. */
const WATCH_PATHS = ["/policy/items", "/policy/consultations", "/gov/submissions/{receiptId}"];
const HUB_ID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

let bench: ReceiptBench;
beforeAll(async () => {
  bench = await startReceiptBench();
  const { lead } = bench;
  const item = bench.hubItemOf(B4_SOURCE_ITEM);
  expect((await bench.record(lead, item, B4_RECEIPT)).status).toBe(200);
  await bench.open(lead, item);
  await bench.list(lead);
  const policyItem = bench.hubItemOf("PACK-ITEM-720001");
  const send = (path: string, body: unknown) => bench.bench.harness.callDoor(lead, "POST", path, { body, headers: { idempotencyKey: randomUUID() } });
  expect((await send(`/items/${policyItem}/decisions`, { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3001"), outcome: "accept", role: seededRoleIds("stakeholder")[0] })).status).toBe(200);
  expect((await send(`/items/${policyItem}/decisions`, { targetKind: "person", targetId: hubIdOfPackItem("PACK-PER-3002"), outcome: "reject" })).status).toBe(200);
  expect((await send(`/items/${policyItem}/links`, { issue: hubIdOfPackItem("PACK-ISS-80001") })).status).toBe(200);
}, 180_000);
afterAll(async () => { await bench?.close(); });

const feedsLog = (): SourceLogEntry[] => bench.bench.harness.sources.feedsMock.requestLog(bench.bench.harness.feedsRun.runId);
const portalLog = (): SourceLogEntry[] => bench.bench.harness.sources.portalMock.requestLog(bench.bench.harness.portalRun.runId);

describe("T-DCF-01 only declared names leave the hub, across a full run (nfr_003, nfr_int_08, us4_8)", () => {
  it("us4_8 the run reached both mocks, so the check below is not empty", () => {
    expect(feedsLog().length).toBeGreaterThan(0);
    expect(portalLog().some((entry) => entry.path === "/gov/submissions/{receiptId}")).toBe(true);
  });

  it.each([["feeds"], ["portal"]] as const)("us4_8 every request to the %s mock holds only the declared parameters and headers, no body and a known path", (source) => {
    for (const entry of source === "feeds" ? feedsLog() : portalLog()) {
      expect(entry.parameterNames.filter((name) => !WATCH_PARAMETERS.includes(name)), `${entry.path} parameters`).toEqual([]);
      expect(entry.headerNames.filter((name) => !DECLARED_HEADERS.includes(name)), `${entry.path} headers`).toEqual([]);
      expect(entry.bodyFieldNames, `${entry.path} body`).toEqual([]);
      expect(WATCH_PATHS, entry.path).toContain(entry.path);
    }
  });

  it("us4_8 no logged entry holds a hub record id or a person's name", () => {
    const names = ["fullName", "stakeholderName", "personId", "issueId", "hubRecordId"];
    for (const entry of [...feedsLog(), ...portalLog()]) {
      // The request identifier is a random id the connector makes for the call (one per request, F-037 T-RID-01), not a hub record id.
      const text = JSON.stringify({ ...entry, requestIdentifier: undefined });
      expect(HUB_ID.test(text), text).toBe(false);
      for (const name of names) expect(text, name).not.toContain(name);
    }
  });

  it("us4_8 the portal was only ever read, with the one receipt id in the path", () => {
    expect(portalLog().every((entry) => entry.method === "GET")).toBe(true);
    expect(bench.portalOtherRequests().filter((entry) => entry.method !== "GET")).toEqual([]);
  });

  // Last, because it adds a request to the feeds log that the tests above must not see.
  it("us4_8 the same check would fail on a hand-made request with an undeclared parameter (so a pass above is not the check doing nothing)", async () => {
    await bench.bench.harness.callSource("feeds", "GET", "/policy/consultations?status=open&stakeholderName=x");
    const last = feedsLog().at(-1)!;
    expect(last.parameterNames.filter((name) => !WATCH_PARAMETERS.includes(name))).toEqual(["stakeholderName"]);
  });
});
