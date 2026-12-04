// T016 (TS-F009-CON-02; FR-010, FR-015, SIM-MCK-05, SIM-CON-04, SIM-CON-05, NFR-INT-03, SC-012, CON-01 delta §7): the
// five fault modes for both pick-up reads, counted in the identity mock's request log.
//
// Times are scaled down so the suite stays fast, keeping each ratio the task names (implementation-notes ASSUMPTION):
//   slow 10 s against a 20 s limit       → slow 0.3 s against a 0.6 s call time limit;
//   Retry-After 30 s                      → Retry-After 1 s, and the wait is measured against it;
//   retryLimit 3                          → 3, so "1 + 3 requests" is counted exactly.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createHttpClient } from "../../connectors/entra-directory/graph-http";
import { createRequestContext } from "../../connectors/shared/request-context";
import type { ConnectorResult } from "../../connectors/shared/result";
import { buildCon01, certificate, type Con01Test } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID, miniAccountObjectId } from "../helpers/mini-identity-seed";

const RETRY_AFTER_SECONDS = 1;
const SLOW_MILLISECONDS = 300;
const RETRY_LIMIT = 3;
const HUB_USER = miniAccountObjectId(1);
const DISABLED_LEAVER = miniAccountObjectId(3);
const UNKNOWN_USER = "0e5a1000-0000-5000-8000-0000000001ff";
// The real HTTPS client, trusting the local certificate, for the one case that answers the first request itself.
const realHttp = createHttpClient(certificate());

let identity: IdentityMockHarness;
beforeAll(async () => {
  identity = await startIdentityMockForTest({ slowDelayMilliseconds: SLOW_MILLISECONDS, throttleRetryAfterSeconds: RETRY_AFTER_SECONDS });
});
afterAll(async () => { await identity.close(); });
afterEach(() => { identity.manager.setFault("default", "none"); });

const fault = (mode: "none" | "down" | "slow" | "throttled" | "bad_data" | "duplicate") => identity.manager.setFault("default", mode);

/** A connector whose service token is already held, so a fault reaches the directory read and not the token request. */
async function warmConnector(settings: Parameters<typeof buildCon01>[1] = {}): Promise<Con01Test> {
  const built = buildCon01(identity, {
    ...settings,
    settings: { retryLimit: RETRY_LIMIT, callTimeLimitSeconds: 2, pageSize: 100, ...settings.settings },
  });
  expect((await built.connector.listGroups(createRequestContext())).status).toBe("success");
  return built;
}

/** One read under test: how to call it, its name in the mock's log, and what one successful call returns. */
interface ReadUnderTest {
  name: string;
  mockOperation: string;
  call: (built: Con01Test) => Promise<ConnectorResult<unknown>>;
  expected: unknown;
}

const READS: ReadUnderTest[] = [
  {
    name: "listGroupMemberAccounts",
    mockOperation: "listGroupMembers",
    call: (built: Con01Test) => built.connector.listGroupMemberAccounts(HUB_GROUP_ID, createRequestContext()),
    expected: [{ objectId: HUB_USER, accountEnabled: true }, { objectId: DISABLED_LEAVER, accountEnabled: false }],
  },
  {
    name: "getUserAccount",
    mockOperation: "getUserAccount",
    call: (built: Con01Test) => built.connector.getUserAccount(DISABLED_LEAVER, createRequestContext()),
    expected: { objectId: DISABLED_LEAVER, accountEnabled: false },
  },
];

/** Counts the mock's log lines for an operation while `run` runs. */
async function countRequests<T>(operationId: string, run: () => Promise<T>): Promise<{ result: T; requests: number }> {
  const from = identity.mock.stateFor("default").readRequestLog().length;
  const result = await run();
  const requests = identity.mock.stateFor("default").readRequestLog().slice(from).filter((line) => line.operationId === operationId).length;
  return { result, requests };
}

const sorted = (value: unknown) =>
  Array.isArray(value) ? [...value].sort((a, b) => String(a.objectId).localeCompare(String(b.objectId))) : value;

describe.each(READS)("TS-F009-CON-02 $name under the five fault modes (SIM-MCK-05)", (read) => {
  it(`TS-F009-CON-02 FR-015 down: unavailable after 1 + ${RETRY_LIMIT} requests`, async () => {
    const built = await warmConnector({ settings: { backOffSeconds: 0.01 } });
    fault("down");
    const { result, requests } = await countRequests(read.mockOperation, () => read.call(built));
    expect(result.status === "failure" && result.error.category).toBe("unavailable");
    expect(requests).toBe(1 + RETRY_LIMIT);
  });

  it("TS-F009-CON-02 FR-015 slow: succeeds within the call time limit", async () => {
    const built = await warmConnector({ settings: { callTimeLimitSeconds: (SLOW_MILLISECONDS * 2) / 1000 } });
    fault("slow");
    const { result, requests } = await countRequests(read.mockOperation, () => read.call(built));
    expect(result.status).toBe("success");
    if (result.status === "success") expect(sorted(result.value)).toEqual(sorted(read.expected));
    expect(requests).toBe(1);
  });

  it("TS-F009-CON-02 FR-010 throttled within retryLimit (429 on the first request only): waits Retry-After, then succeeds", async () => {
    // The mock's `throttled` mode answers 429 every time, so this one case answers the first directory read itself.
    let throttledOnce = false;
    const throttleFirst = buildCon01(identity, {
      settings: { retryLimit: RETRY_LIMIT, callTimeLimitSeconds: 2, pageSize: 100 },
      options: {
        http: async (outgoing) => {
          if (outgoing.url.includes("/graph/v1.0/") && !throttledOnce) {
            throttledOnce = true;
            const body = JSON.stringify({ error: { code: "TooManyRequests", message: "Too many requests.", innerError: { date: new Date().toISOString(), "request-id": "x" } } });
            return { status: 429, headers: { "retry-after": String(RETRY_AFTER_SECONDS) }, text: body };
          }
          return realHttp(outgoing);
        },
      },
    });
    const started = Date.now();
    const result = await read.call(throttleFirst);
    expect(throttledOnce).toBe(true);
    expect(Date.now() - started).toBeGreaterThanOrEqual(RETRY_AFTER_SECONDS * 1000);
    expect(result.status).toBe("success");
    if (result.status === "success") expect(result.retryCount).toBe(1);
  });

  it(`TS-F009-CON-02 FR-010 throttled beyond retryLimit (429 every time): throttled after 1 + ${RETRY_LIMIT} requests, each retry at least Retry-After after the last`, async () => {
    const built = await warmConnector({ settings: { callTimeLimitSeconds: 2 } });
    fault("throttled");
    const started = Date.now();
    const { result, requests } = await countRequests(read.mockOperation, () => read.call(built));
    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(requests).toBe(1 + RETRY_LIMIT);
    expect(Date.now() - started).toBeGreaterThanOrEqual(RETRY_LIMIT * RETRY_AFTER_SECONDS * 1000);
  }, 20_000);

  it("TS-F009-CON-02 FR-015 bad_data: bad_data after exactly 1 request (not retried), no partial value", async () => {
    const built = await warmConnector();
    fault("bad_data");
    const { result, requests } = await countRequests(read.mockOperation, () => read.call(built));
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect("value" in result).toBe(false);
    expect(requests).toBe(1);
  });

  it("TS-F009-CON-02 FR-015 duplicate: each account is returned once", async () => {
    const built = await warmConnector();
    fault("duplicate");
    const result = await read.call(built);
    expect(result.status).toBe("success");
    if (result.status === "success") expect(sorted(result.value)).toEqual(sorted(read.expected));
  });
});

describe("TS-F009-CON-02 getUserAccount on an unknown user", () => {
  it("TS-F009-CON-02 FR-015 is not_found after exactly 1 request (not retried)", async () => {
    const built = await warmConnector();
    const { result, requests } = await countRequests("getUserAccount", () => built.connector.getUserAccount(UNKNOWN_USER, createRequestContext()));
    expect(result.status === "failure" && result.error.category).toBe("not_found");
    expect(requests).toBe(1);
  });
});
