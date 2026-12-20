// T038 (F-039 FR-008, FR-011, NFR-INT-03, NFR-AVL-11, SIM-CON-05): CON-21 hands each submission on once, by identifier. A
// failure on page 2 gives page 1's items and what stopped the read; the next read gives the rest and none twice; an
// item that fails the contract is rejected and not recorded; the identifier is recorded before the result is returned
// (T-EXO-01). Synthetic data only; the pages are a stub's.
import { describe, expect, it } from "vitest";
import { createPowerPagesConnector } from "../../connectors/power-pages";
import type { HandedOnSubmissions } from "../../connectors/power-pages/port";
import { simulatedPortalSettings } from "../../connectors/power-pages/settings";
import type { Transport, TransportReply, TransportRequest } from "../../connectors/shared/dataverse-read-client";

const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };
const ids = [1, 2, 3, 4].map((number) => `5eed0393-0000-4000-8000-00000000000${number}`);
const rowOf = (id: string) => ({
  srih_consultationsubmissionid: id, srih_consultationreference: "CONS-SIM-001", srih_submittername: "Synthetic Submitter",
  srih_submissiontext: "A synthetic procedural submission.", createdon: "2026-12-01T01:02:03Z",
});
const NEXT = "https://127.0.0.1:3465/api/data/v9.2/srih_consultationsubmissions?$skiptoken=page2";
const context = { requestContext: { requestIdentifier: "6f1c2c2e-0c53-4d0b-9a60-1d0e9b1f2a77" } };
const connectorOver = (transport: Transport) =>
  createPowerPagesConnector(simulatedPortalSettings({ retryLimit: 0, attemptTimeoutMilliseconds: 500, totalBudgetMilliseconds: 1_000 }), {
    transport, tokenSource: async () => "service-token", testOnlyCatalogueEntry: VIEW,
  });

/** The store, with the order of what happened to it. */
function recordingStore() {
  const held = new Set<string>();
  const events: string[] = [];
  const store: HandedOnSubmissions = {
    has: (id) => held.has(id),
    addAll: (more) => { events.push(`addAll:${more.length}`); more.forEach((id) => held.add(id)); },
    count: () => held.size,
  };
  return { store, held, events };
}

/** Two pages of two. `secondPage` is what page 2 does. */
function twoPages(secondPage: () => TransportReply) {
  const requests: TransportRequest[] = [];
  const transport: Transport = async (request) => {
    requests.push(request);
    if (request.url.includes("skiptoken=page2")) return secondPage();
    return { status: 200, headers: {}, body: { value: [rowOf(ids[0]), rowOf(ids[1])], "@odata.nextLink": NEXT } };
  };
  return { transport, requests };
}
const secondPageOk = (): TransportReply => ({ status: 200, headers: {}, body: { value: [rowOf(ids[2]), rowOf(ids[3])] } });

describe("T-EXO-01 each submission is handed on once", () => {
  it("hands on all four across two pages, then none on the next read", async () => {
    const { store } = recordingStore();
    const connector = connectorOver(twoPages(secondPageOk).transport);
    const first = await connector.readNewSubmissions(context, store);
    const second = await connector.readNewSubmissions(context, store);
    if (first.status !== "success" || second.status !== "success") throw new Error("expected success");
    expect(first.value.handedOn.map((item) => item.submissionId)).toEqual(ids);
    expect(first.value).toMatchObject({ rejected: [], duplicatesSkipped: 0, interruptedBy: null });
    expect(second.value).toMatchObject({ handedOn: [], duplicatesSkipped: 4, interruptedBy: null });
  });

  it("gives page 1's items and the category when page 2 fails, then the rest and none twice on the next read", async () => {
    const { store, held } = recordingStore();
    let failing = true;
    const connector = connectorOver(twoPages(() => (failing ? { status: 503, headers: {}, body: undefined } : secondPageOk())).transport);
    const interrupted = await connector.readNewSubmissions(context, store);
    if (interrupted.status !== "success") throw new Error("a read that got page 1 is not a failure");
    expect(interrupted.value.handedOn.map((item) => item.submissionId)).toEqual([ids[0], ids[1]]);
    expect(interrupted.value.interruptedBy).toBe("unavailable");
    expect([...held]).toEqual([ids[0], ids[1]]);

    failing = false;
    const rest = await connector.readNewSubmissions(context, store);
    if (rest.status !== "success") throw new Error("expected success");
    expect(rest.value.handedOn.map((item) => item.submissionId)).toEqual([ids[2], ids[3]]);
    expect(rest.value.duplicatesSkipped).toBe(2);
    expect([...held].sort()).toEqual(ids);
  });

  it("is the failure itself when nothing was read", async () => {
    const { store } = recordingStore();
    const connector = connectorOver(async () => ({ status: 503, headers: {}, body: undefined }));
    expect(await connector.readNewSubmissions(context, store)).toMatchObject({ status: "failure", error: { category: "unavailable" } });
    expect(store.count()).toBe(0);
  });

  it("skips an id repeated in the same read and counts it", async () => {
    const { store } = recordingStore();
    const connector = connectorOver(twoPages(() => ({ status: 200, headers: {}, body: { value: [rowOf(ids[1]), rowOf(ids[2])] } })).transport);
    const result = await connector.readNewSubmissions(context, store);
    if (result.status !== "success") throw new Error("expected success");
    expect(result.value.handedOn.map((item) => item.submissionId)).toEqual([ids[0], ids[1], ids[2]]);
    expect(result.value.duplicatesSkipped).toBe(1);
  });

  it("rejects an item that fails the contract, does not record it, and goes on", async () => {
    const { store, held } = recordingStore();
    const broken = { ...rowOf(ids[1]), srih_submissiontext: undefined };
    const connector = connectorOver(async () => ({ status: 200, headers: {}, body: { value: [rowOf(ids[0]), broken, rowOf(ids[2])] } }));
    const result = await connector.readNewSubmissions(context, store);
    if (result.status !== "success") throw new Error("expected success");
    expect(result.value.handedOn.map((item) => item.submissionId)).toEqual([ids[0], ids[2]]);
    expect(result.value.rejected).toEqual([{ submissionId: ids[1], category: "bad_data" }]);
    expect(held.has(ids[1])).toBe(false);
  });

  it("records the identifiers before the result is returned", async () => {
    const { store, events } = recordingStore();
    const connector = connectorOver(twoPages(secondPageOk).transport);
    const pending = connector.readNewSubmissions(context, store);
    expect(events).toEqual([]);
    const result = await pending;
    if (result.status !== "success") throw new Error("expected success");
    // The store already holds every id handed on by the time the caller has the result.
    expect(events.length).toBeGreaterThan(0);
    expect(result.value.handedOn.every((item) => store.has(String(item.submissionId)))).toBe(true);
  });

  it("stops at the page limit with what it has, and says so, never passing a short list on as complete", async () => {
    const { store } = recordingStore();
    const transport: Transport = async () => ({ status: 200, headers: {}, body: { value: [], "@odata.nextLink": NEXT } });
    const connector = createPowerPagesConnector(simulatedPortalSettings({ retryLimit: 0, maxPages: 3 }), { transport, tokenSource: async () => "t", testOnlyCatalogueEntry: VIEW });
    const result = await connector.readNewSubmissions(context, store);
    expect(result).toMatchObject({ status: "success", value: { handedOn: [], interruptedBy: "bad_data" } });
  });
});
