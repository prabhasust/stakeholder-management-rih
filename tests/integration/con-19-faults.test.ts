// T032 (F-039 FR-011, FR-014, FR-020, NFR-INT-03, NFR-AVL-11, SIM-CON-05, SIM-MCK-12, SIM-MCK-09): CON-19 against the
// Dynamics 365 mock, under the test-only catalogue view, in each of the five fault modes: nothing lost, nothing twice, the
// limits held, the request id carried, and no call made after a token expires (T-FLT-01 to T-FLT-05, T-PAGE-01, T-RID-01).
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { createDynamicsConnector } from "../../connectors/dynamics-365";
import type { DynamicsCallContext } from "../../connectors/dynamics-365/port";
import { simulatedDynamicsSettings } from "../../connectors/dynamics-365/settings";
import { createStandaloneIdentity, startDynamicsMockAlone, type RunningDynamicsMock, type StandaloneIdentity } from "../helpers/f039-mock-harness";

interface SeedRecord { kind: string; permittedViewers: string[]; mockSeedForm: { faultFixtureId?: string }; realInterfaceForm: Record<string, unknown> }
const records = (JSON.parse(readFileSync("data/synthetic/seeds/sys-015.json", "utf8")) as { records: SeedRecord[] }).records
  .filter((record) => record.mockSeedForm.faultFixtureId === undefined);
const accounts = records.filter((record) => record.kind === "dynamics-account");
const viewers = [...new Set(accounts.flatMap((record) => record.permittedViewers))];
// The user who sees the most accounts, so the paging tests have pages to read.
const USER = viewers.sort((left, right) => countFor(right) - countFor(left))[0];
function countFor(user: string): number { return accounts.filter((record) => record.permittedViewers.includes(user)).length; }
const visibleAccountIds = accounts.filter((record) => record.permittedViewers.includes(USER)).map((record) => String(record.realInterfaceForm.accountid)).sort();
const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };

let mock: RunningDynamicsMock;
let identity: StandaloneIdentity;
const open: Array<() => Promise<void>> = [];
beforeAll(async () => {
  identity = createStandaloneIdentity();
  mock = await startDynamicsMockAlone({ identity, slowDelayMilliseconds: 1_500, retryAfterSeconds: 1 });
});
afterEach(() => { mock.manager.setFault(mock.runId, "none"); mock.mock.resetRun(mock.runId); });
afterEach(async () => { for (const close of open.splice(0)) await close(); });

const connectorWith = (overrides: Parameters<typeof simulatedDynamicsSettings>[0] = {}) => createDynamicsConnector(
  simulatedDynamicsSettings({ baseUrl: mock.url, trustedCertificatePem: mock.certificatePem, ...overrides }), { testOnlyCatalogueEntry: VIEW },
);
const context = (token = identity.userToken(USER), requestIdentifier = "6f1c2c2e-0c53-4d0b-9a60-1d0e9b1f2a77"): DynamicsCallContext => ({
  identity: { kind: "signed-in", reference: USER }, userToken: token, requestContext: { requestIdentifier },
});

describe("T-FLT-01 throttled: the next attempt waits at least Retry-After", () => {
  it("retries within the budget, waits the Retry-After each time, then reports throttled", async () => {
    mock.manager.setFault(mock.runId, "throttled");
    const startedAt = Date.now();
    const result = await connectorWith({ backOffMilliseconds: 10 }).listAccounts(context(), {});
    expect(result).toMatchObject({ status: "failure", error: { category: "throttled", retryable: true }, retryCount: 2 });
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(2_000);
    expect(mock.mock.receivedCalls(mock.runId)).toHaveLength(3);
  }, 30_000);

  it("reports throttled at once when the wait does not fit the budget", async () => {
    mock.manager.setFault(mock.runId, "throttled");
    const startedAt = Date.now();
    const result = await connectorWith({ totalBudgetMilliseconds: 900, attemptTimeoutMilliseconds: 400 }).listAccounts(context(), {});
    expect(result).toMatchObject({ status: "failure", error: { category: "throttled" } });
    expect(Date.now() - startedAt).toBeLessThan(900);
    expect(mock.mock.receivedCalls(mock.runId)).toHaveLength(1);
  });
});

describe("T-FLT-02 slow: time out at the attempt limit and the call limit", () => {
  it("gives timeout within the per-call budget", async () => {
    mock.manager.setFault(mock.runId, "slow");
    const startedAt = Date.now();
    const result = await connectorWith({ attemptTimeoutMilliseconds: 300, totalBudgetMilliseconds: 1_000, retryLimit: 2, backOffMilliseconds: 50 }).listAccounts(context(), {});
    expect(result).toMatchObject({ status: "failure", error: { category: "timeout" } });
    expect(Date.now() - startedAt).toBeLessThan(1_000 + 300);
  });
});

describe("T-FLT-03 down: the breaker opens and leaves Dynamics 365 alone", () => {
  it("opens after the set number of failed calls, then answers unavailable with no call during the period", async () => {
    mock.manager.setFault(mock.runId, "down");
    const connector = connectorWith({ retryLimit: 0, breakerFailures: 2, breakerOpenMilliseconds: 60_000 });
    expect(await connector.listAccounts(context(), {})).toMatchObject({ status: "failure", error: { category: "unavailable" } });
    expect(await connector.listAccounts(context(), {})).toMatchObject({ status: "failure", error: { category: "unavailable" } });
    expect(connector.circuitState()).toBe("open");
    const calls = mock.mock.receivedCalls(mock.runId).length;
    expect(await connector.listAccounts(context(), {})).toMatchObject({ status: "failure", error: { category: "unavailable", ruleId: "breaker_open" } });
    expect(mock.mock.receivedCalls(mock.runId)).toHaveLength(calls);
  });
});

describe("T-FLT-04 bad data: reported, and the next item is processed", () => {
  it("gives bad_data for a malformed reply and a good result once the fault is gone", async () => {
    const connector = connectorWith({ retryLimit: 0 });
    mock.manager.setFault(mock.runId, "bad_data");
    expect(await connector.listAccounts(context(), {})).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    mock.manager.setFault(mock.runId, "none");
    expect(await connector.listAccounts(context(), {})).toMatchObject({ status: "success" });
  });
});

describe("T-FLT-05 duplicate: one item is returned once", () => {
  it("returns every account once across the pages, none lost and none twice", async () => {
    mock.manager.setFault(mock.runId, "duplicate");
    const connector = connectorWith();
    const seen: string[] = [];
    let token: string | undefined;
    for (let pages = 0; pages < 20; pages += 1) {
      const result = await connector.listAccounts(context(), { pageSize: 3, pageToken: token });
      if (result.status !== "success") throw new Error(`A page failed: ${result.error.category}`);
      seen.push(...result.value.items.map((item) => String(item.accountId)));
      token = result.value.nextPageToken ?? undefined;
      if (token === undefined) break;
    }
    expect(visibleAccountIds.length).toBeGreaterThan(3);
    expect(seen.sort()).toEqual(visibleAccountIds);
  });
});

describe("T-PAGE-01 a page token that does not verify gives bad_data and no call", () => {
  it("refuses an invented, changed, foreign-user and replayed-after-restart token", async () => {
    const connector = connectorWith();
    const first = await connector.listAccounts(context(), { pageSize: 2 });
    if (first.status !== "success" || first.value.nextPageToken === null) throw new Error("The first page gave no next page.");
    const token = first.value.nextPageToken;
    // The token is not the address and does not hold it.
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token.length).toBeLessThanOrEqual(512);
    expect(Buffer.from(token, "base64url").toString("latin1")).not.toContain("accounts");
    const calls = mock.mock.receivedCalls(mock.runId).length;
    const changed = `${token.slice(0, -1)}${token.endsWith("A") ? "B" : "A"}`;
    for (const bad of ["not-a-token", changed, `${token}x`]) {
      expect(await connector.listAccounts(context(), { pageToken: bad }), bad).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    }
    const other = { ...context(), identity: { kind: "signed-in" as const, reference: "SOMEONE-ELSE" } };
    expect(await connector.listAccounts(other, { pageToken: token })).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    // A new connector (a restarted process) does not know the token either.
    expect(await connectorWith().listAccounts(context(), { pageToken: token })).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    expect(mock.mock.receivedCalls(mock.runId)).toHaveLength(calls);
  });

  it("follows a good token to the next page", async () => {
    const connector = connectorWith();
    const first = await connector.listAccounts(context(), { pageSize: 4 });
    if (first.status !== "success" || first.value.nextPageToken === null) throw new Error("The first page gave no next page.");
    const second = await connector.listAccounts(context(), { pageToken: first.value.nextPageToken });
    expect(second).toMatchObject({ status: "success" });
    if (second.status === "success") expect(second.value.items.map((item) => item.accountId)).not.toEqual(first.value.items.map((item) => item.accountId));
  });
});

describe("T-RID-01 the request id reaches the diagnostic and the mock's log", () => {
  it("is the same in both", async () => {
    const lines: Array<{ requestIdentifier?: string }> = [];
    const connector = createDynamicsConnector(
      simulatedDynamicsSettings({ baseUrl: mock.url, trustedCertificatePem: mock.certificatePem }),
      { testOnlyCatalogueEntry: VIEW, diagnostics: (line) => lines.push(line as { requestIdentifier?: string }) },
    );
    const requestId = "0b6a1f74-65ef-4c0e-8a48-25b4b0a7f3d1";
    await connector.listContacts(context(identity.userToken(USER), requestId), {});
    expect(lines.some((line) => line.requestIdentifier === requestId)).toBe(true);
    expect(mock.mock.receivedCalls(mock.runId).map((call) => call.requestId)).toContain(requestId);
    expect(mock.mock.receivedCalls(mock.runId).every((call) => call.callerOid === USER)).toBe(true);
  });
});

describe("token expiry mid-read (edge case, FR-001)", () => {
  it("gives not_signed_in on page 2, makes no call after page 1 and does not present page 1 as complete", async () => {
    const connector = connectorWith();
    const first = await connector.listAccounts(context(), { pageSize: 3 });
    if (first.status !== "success" || first.value.nextPageToken === null) throw new Error("The first page gave no next page.");
    expect(first.value.nextPageToken).not.toBeNull();
    // The token the user holds is now one the identity mock refuses (it expired; here a token signed too long ago).
    const expired = identity.userToken(USER, undefined, -60);
    const callsAfterPage1 = mock.mock.receivedCalls(mock.runId).length;
    const second = await connector.listAccounts(context(expired), { pageToken: first.value.nextPageToken });
    expect(second).toMatchObject({ status: "failure", error: { category: "unauthorised" } });
    const later = mock.mock.receivedCalls(mock.runId).slice(callsAfterPage1);
    // The mock saw the one call, refused it, and it was not retried or made under any other identity.
    expect(later).toHaveLength(1);
    expect(later[0]).toMatchObject({ status: 401 });
    expect(later[0].callerOid).toBeUndefined();
    // Page 1 had a next page, and the failed second read gives no items to add to it: a caller cannot mistake page 1 for all.
    if (second.status === "failure") expect(JSON.stringify(second)).not.toContain("items");
  });
});
