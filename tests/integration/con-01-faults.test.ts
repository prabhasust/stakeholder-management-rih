// FR-008, FR-014, FR-019, NFR-INT-03, SIM-CON-01, SIM-CON-04, SIM-CON-05, SIM-MCK-05 (SC-003, threat T-19): CON-01 under
// each of the five fault modes. The service token is fetched once before the fault, so each case tests the directory
// listing and not the token request.
import { afterEach, beforeAll, afterAll, describe, expect, it } from "vitest";
import { createHttpClient, type HttpClient } from "../../connectors/entra-directory/graph-http";
import { createDirectoryConnector } from "../../connectors/entra-directory/directory-connector";
import { createRequestContext } from "../../connectors/shared/request-context";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { buildCon01, certificate, testSettings, type Con01Test } from "../helpers/con01-harness";
import {
  CONNECTOR_CREDENTIAL_NAME, CONNECTOR_CREDENTIAL_VALUE, startIdentityMockForTest, type IdentityMockHarness,
} from "../helpers/identity-mock-harness";
import { miniAccountObjectId } from "../helpers/mini-identity-seed";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest({ slowDelayMilliseconds: 800, throttleRetryAfterSeconds: 1 }); });
afterAll(async () => { await identity.close(); });
afterEach(() => { identity.manager.setFault("default", "none"); });

const fault = (mode: "none" | "down" | "slow" | "throttled" | "bad_data" | "duplicate") => identity.manager.setFault("default", mode);

/** A connector whose token is already held, so a fault changes the directory calls only. */
async function warmConnector(change: Parameters<typeof buildCon01>[1] = {}): Promise<Con01Test> {
  const built = buildCon01(identity, { ...change, settings: { callTimeLimitSeconds: 0.3, ...change.settings } });
  expect((await built.connector.listGroups(createRequestContext())).status).toBe("success");
  built.requests.length = 0;
  built.diagnostics.length = 0;
  return built;
}

const directoryCalls = (built: Con01Test) => built.requests.filter((request) => request.url.includes("/graph/v1.0/")).length;
const seededUsers = [1, 2, 3].map(miniAccountObjectId).sort();

describe("down", () => {
  it("ends as unavailable after its retries, opens the circuit, makes no call while it is open, and calls again after the period", async () => {
    const built = await warmConnector({ settings: { failurePeriodSeconds: 0.6 } });
    fault("down");
    const failed = await built.connector.listUsers(createRequestContext());
    expect(failed.status === "failure" && failed.error.category).toBe("unavailable");
    expect(failed.retryCount).toBe(2);
    expect(directoryCalls(built)).toBe(3); // the first try and two retries

    const callsBefore = built.requests.length;
    const logBefore = identity.mock.stateFor("default").readRequestLog().length;
    const refused = await built.connector.listUsers(createRequestContext());
    expect(refused.status === "failure" && refused.error.category).toBe("unavailable");
    expect(built.requests.length).toBe(callsBefore);
    expect(identity.mock.stateFor("default").readRequestLog().length).toBe(logBefore);

    fault("none");
    await new Promise((resolve) => setTimeout(resolve, 700));
    const recovered = await built.connector.listUsers(createRequestContext());
    expect(recovered.status).toBe("success");
  });
});

describe("slow", () => {
  it("ends as timeout after its retries when the reply is later than the call time limit", async () => {
    const built = await warmConnector();
    fault("slow");
    const result = await built.connector.listUsers(createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("timeout");
  });
});

describe("throttled", () => {
  it("waits the Retry-After time before each retry and never loops past the retry limit", async () => {
    const built = await warmConnector({ settings: { retryLimit: 1, callTimeLimitSeconds: 3 } });
    fault("throttled");
    const started = Date.now();
    const result = await built.connector.listUsers(createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(Date.now() - started).toBeGreaterThanOrEqual(1000);
    expect(directoryCalls(built)).toBe(2);
  });
});

describe("bad_data", () => {
  it("returns bad_data and no partial list", async () => {
    const built = await warmConnector();
    fault("bad_data");
    const result = await built.connector.listUsers(createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect("value" in result).toBe(false);
  });
});

describe("duplicate", () => {
  it("keeps one item per id and counts the repeats in diagnostics", async () => {
    const built = await warmConnector({ settings: { pageSize: 100 } });
    fault("duplicate");
    const result = await built.connector.listUsers(createRequestContext());
    expect(result.status).toBe("success");
    if (result.status === "success") expect(result.value.map((user) => user.objectId).sort()).toEqual(seededUsers);
    expect(built.diagnostics[0].duplicateCount).toBe(3);
  });
});

describe("no item lost", () => {
  it("a listing whose second page fails once and is retried returns every seeded item once", async () => {
    const real = createHttpClient(certificate());
    let failedOnce = false;
    const http: HttpClient = async (outgoing) => {
      if (outgoing.url.includes("skiptoken") && !failedOnce) {
        failedOnce = true;
        return { status: 503, headers: {}, text: JSON.stringify({ error: { code: "ServiceUnavailable", message: "x" } }) };
      }
      return real(outgoing);
    };
    const connector = createDirectoryConnector({
      environment: "simulation", mode: "simulated", settings: testSettings(identity),
      secrets: new LocalVaultStandIn({ [CONNECTOR_CREDENTIAL_NAME]: CONNECTOR_CREDENTIAL_VALUE }), http, onDiagnostic: () => {},
    });
    const result = await connector.listUsers(createRequestContext());
    expect(failedOnce).toBe(true);
    expect(result.status).toBe("success");
    if (result.status === "success") {
      expect(result.retryCount).toBe(1);
      expect(result.value.map((user) => user.objectId).sort()).toEqual(seededUsers);
    }
  });
});
