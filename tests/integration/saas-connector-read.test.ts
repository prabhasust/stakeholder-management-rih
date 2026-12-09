// F-041 T018: T-ID-01, T-READ-01, T-READ-02, T-READ-03 (the connector part), T-FLT-04 and T-FLT-05 against the mock
// (FR-001, FR-002, FR-004; NFR-INT-07; SIM-CON-06, SIM-CON-08). The expected records come from the seed.
import { afterEach, describe, expect, it } from "vitest";
import { listenOnLoopback } from "../../mocks/outlook-mail/server";
import { seedRecords } from "../helpers/saas-seed-file";
import { startSaasHarness, type SaasHarness } from "../helpers/saas-harness";
import { EVERYTHING } from "../helpers/saas-mock-harness";
import { createSaasProductConnector } from "../../connectors/saas-product";
import { simulatedSaasSettings } from "../../connectors/saas-product/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";

let harness: SaasHarness;
afterEach(async () => {
  await harness?.close();
});

const read = (changedSince = EVERYTHING) => harness.connector.readChangedRecords(harness.context(), { changedSince });
const idsOf = (result: Awaited<ReturnType<typeof read>>): string[] =>
  result.status === "success" ? result.value.map((record) => record.productId) : [];
const seededIds = (): string[] => seedRecords().map((item) => String(item.mockSeedForm.productId)).sort();

describe("T-ID-01 the hub calls as itself", () => {
  it("sends the service key from the secret store, a request id and no bearer token", async () => {
    harness = await startSaasHarness();
    const context = harness.context();

    await harness.connector.readChangedRecords(context, { changedSince: EVERYTHING });

    const [call] = harness.server.mock.receivedCalls(harness.server.runId);
    expect(call).toMatchObject({ status: 200, requestId: context.requestContext.requestIdentifier });
    expect(call?.headerNames).toContain("x-api-key");
    expect(call?.headerNames).not.toContain("authorization");
  });
});

describe("T-READ-01 changes since a time", () => {
  it("returns each record changed at or after the time once, and none changed before it", async () => {
    harness = await startSaasHarness();
    const all = await read();
    expect(idsOf(all).sort()).toEqual(seededIds());
    const records = all.status === "success" ? [...all.value].sort((a, b) => a.changedAt.localeCompare(b.changedAt)) : [];
    const middle = records[10]!.changedAt;

    const later = await read(middle);

    expect(idsOf(later).sort()).toEqual(records.filter((record) => record.changedAt >= middle).map((record) => record.productId).sort());
    expect(new Set(idsOf(later)).size).toBe(idsOf(later).length);
  });
});

describe("T-READ-02 and T-READ-03 paging", () => {
  it("follows three pages for 120 records", async () => {
    harness = await startSaasHarness();
    const added = Array.from({ length: 100 }, (_, index) => ({
      id: `SAAS-ADD-${index}`, subject: "Added", occursOn: "2026-12-01", contactRef: "GOV-001", modifiedAt: new Date().toISOString(),
    }));
    harness.server.mock.addRecords(harness.server.runId, added);

    const result = await read();

    expect(new Set(idsOf(result)).size).toBe(120);
    expect(idsOf(result)).toHaveLength(120);
    expect(harness.server.mock.receivedCalls(harness.server.runId)).toHaveLength(3);
  });

  it("gives up after page 20 and returns no partial list", async () => {
    let pages = 0;
    const endless = await listenOnLoopback(0, async (_request, response) => {
      pages += 1;
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ records: [], nextCursor: `page${pages}` }));
    }, { status: 503 });
    const connector = createSaasProductConnector(
      simulatedSaasSettings({ baseUrl: endless.url, trustedCertificatePem: endless.certificatePem }),
      new LocalVaultStandIn({ "saas-service-key": "test-only-key" }),
    );

    const result = await connector.readChangedRecords({ requestContext: createRequestContext(), actingAs: "service" }, { changedSince: EVERYTHING });
    await endless.close();

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", ruleId: "too_many_pages" } });
    expect(pages).toBe(20);
  });
});

describe("T-FLT-04 and T-FLT-05 bad and repeated data", () => {
  it("refuses a malformed reply and succeeds on the next call", async () => {
    harness = await startSaasHarness();
    harness.server.manager.setFault(harness.server.runId, "bad_data");

    expect(await read()).toMatchObject({ status: "failure", error: { category: "bad_data", ruleId: "reply_not_contract" } });

    harness.server.manager.setFault(harness.server.runId, "none");
    expect(idsOf(await read()).sort()).toEqual(seededIds());
  });

  it("returns a record the product repeats only once", async () => {
    harness = await startSaasHarness();
    harness.server.manager.setFault(harness.server.runId, "duplicate");

    expect(idsOf(await read()).sort()).toEqual(seededIds());
  });
});
