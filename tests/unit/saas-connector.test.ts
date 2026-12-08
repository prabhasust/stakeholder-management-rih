// F-041 T018: T-OPS-01, T-MAP-01 and T-FLT-07 (FR-001, FR-003; SIM-CON-01, SIM-CON-04, SIM-CON-07).
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSaasProductConnector } from "../../connectors/saas-product";
import { simulatedSaasSettings } from "../../connectors/saas-product/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { listenOnLoopback } from "../../mocks/outlook-mail/server";

const secrets = new LocalVaultStandIn({ "saas-service-key": "test-only-key" });
const context = () => ({ requestContext: createRequestContext(), actingAs: "service" as const });
const open: Array<() => Promise<void>> = [];

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(open.splice(0).map((close) => close()));
});

/** A product that answers every call the same way, and counts the calls. */
async function productAnswering(status: number, body: unknown) {
  const calls: string[] = [];
  const listening = await listenOnLoopback(0, async (request, response) => {
    calls.push(request.url ?? "");
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  }, { status: 503 });
  open.push(listening.close);
  const connector = createSaasProductConnector(
    simulatedSaasSettings({ baseUrl: listening.url, trustedCertificatePem: listening.certificatePem }), secrets,
  );
  return { connector, calls };
}

describe("T-OPS-01 what the connector can do", () => {
  it("has exactly four operations and no delete or other write", () => {
    const connector = createSaasProductConnector(simulatedSaasSettings(), secrets);

    expect(connector.capabilities()).toEqual(["sendRecord", "readChangedRecords", "health", "capabilities"]);
    // Every member by name, so any new one fails here. `gate` and `circuitState` are checks the hub reads, and
    // neither reaches the product.
    expect(Object.keys(connector).sort()).toEqual(["capabilities", "circuitState", "gate", "health", "readChangedRecords", "sendRecord"]);
  });
});

describe("T-MAP-01 product names stay inside the connector", () => {
  it("returns each product field under the hub's name", async () => {
    const { connector } = await productAnswering(200, {
      records: [{ id: "SAAS-REC-1", subject: "A subject", occursOn: "2026-12-01", contactRef: "GOV-001", modifiedAt: "2026-12-02T00:00:00Z" }],
      nextCursor: null,
    });

    const result = await connector.readChangedRecords(context(), { changedSince: "2026-12-01T00:00:00Z" });

    expect(result.status === "success" && result.value).toStrictEqual([
      { productId: "SAAS-REC-1", title: "A subject", date: "2026-12-01", linkedStakeholderRef: "GOV-001", changedAt: "2026-12-02T00:00:00Z" },
    ]);
  });

  it("refuses a reply that carries a property the contract does not declare", async () => {
    const { connector } = await productAnswering(200, { records: [], nextCursor: null, extra: "x" });

    const result = await connector.readChangedRecords(context(), { changedSince: "2026-12-01T00:00:00Z" });

    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", ruleId: "reply_not_contract" } });
  });
});

describe("T-READ-05 one record given twice (T056, data-model §1)", () => {
  const copy = (subject: string, modifiedAt: string) =>
    ({ id: "SAAS-REC-1", subject, occursOn: "2026-12-01", contactRef: "GOV-001", modifiedAt });
  const older = copy("Older", "2026-12-02T09:00:00Z");
  // The same moment written with an offset sorts differently as text, so the times are compared as times.
  const newer = copy("Newer", "2026-12-02T08:00:00-02:00");

  it.each([["newest first", [newer, older]], ["newest last", [older, newer]]])("keeps the latest copy, %s", async (_order, records) => {
    const { connector } = await productAnswering(200, { records, nextCursor: null });

    const result = await connector.readChangedRecords(context(), { changedSince: "2026-12-01T00:00:00Z" });

    expect(result.status === "success" && result.value.map((record) => record.title)).toEqual(["Newer"]);
  });
});

describe("T-FLT-10 the waits between attempts (T057, data-model §7)", () => {
  it.each([
    ["the most the spread adds", 1, [480, 960]],
    ["the most the spread takes off", 0, [320, 640]],
  ])("are 400 and 800 ms, moved by a fifth: %s", async (_case, random, waits) => {
    const { connector } = await productAnswering(503, { code: "unavailable" });
    vi.spyOn(Math, "random").mockReturnValue(random);
    const timers = vi.spyOn(globalThis, "setTimeout");

    await connector.readChangedRecords(context(), { changedSince: "2026-12-01T00:00:00Z" });

    expect(timers.mock.calls.map(([, milliseconds]) => milliseconds)).toEqual(expect.arrayContaining(waits));
  }, 20_000);
});

describe("T-FLT-07 a refusal is not retried", () => {
  it.each([
    [400, "bad_data"], [401, "unauthorised"], [403, "forbidden"], [404, "not_found"], [409, "conflict"], [413, "bad_data"],
  ])("calls once for %i and reports %s", async (status, category) => {
    const { connector, calls } = await productAnswering(status, { code: "invalid_request" });

    const result = await connector.readChangedRecords(context(), { changedSince: "2026-12-01T00:00:00Z" });

    expect(result).toMatchObject({ status: "failure", error: { category, retryable: false } });
    expect(calls).toHaveLength(1);
  });
});

describe("T-FLT-08 only a 502, 503 or 504 is tried again (FR-013)", () => {
  const readFrom = (connector: Awaited<ReturnType<typeof productAnswering>>["connector"]) =>
    connector.readChangedRecords(context(), { changedSince: "2026-12-01T00:00:00Z" });

  it.each([500, 501, 505])("calls once for %i and reports a final unavailable", async (status) => {
    const { connector, calls } = await productAnswering(status, { code: "unavailable" });

    const result = await readFrom(connector);

    expect(result).toMatchObject({ status: "failure", error: { category: "unavailable", retryable: false }, retryCount: 0 });
    expect(calls).toHaveLength(1);
  });

  it.each([502, 503, 504])("makes three attempts for %i", async (status) => {
    const { connector, calls } = await productAnswering(status, { code: "unavailable" });

    const result = await readFrom(connector);

    expect(result).toMatchObject({ status: "failure", error: { category: "unavailable", retryable: true }, retryCount: 2 });
    expect(calls).toHaveLength(3);
  }, 20_000);
});
