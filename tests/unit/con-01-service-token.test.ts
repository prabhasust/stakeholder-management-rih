// FR-006, FR-013, NFR-SEC-A06 (threat T-18): the connector's token comes from client credentials, the secret is read by
// name through SecretStore, and the secret's value is in no diagnostic, log line or message.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createDirectoryConnector } from "../../connectors/entra-directory/directory-connector";
import { createHttpClient, type HttpClient } from "../../connectors/entra-directory/graph-http";
import type { SecretStore } from "../../connectors/shared/secret-store";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01, certificate, testSettings } from "../helpers/con01-harness";
import {
  CONNECTOR_CREDENTIAL_NAME, CONNECTOR_CREDENTIAL_VALUE, startIdentityMockForTest, type IdentityMockHarness,
} from "../helpers/identity-mock-harness";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

describe("CON-01 service token", () => {
  it("reads the secret by credentialName through SecretStore and gets the token by client credentials", async () => {
    const getSecret = vi.fn((name: string) => (name === CONNECTOR_CREDENTIAL_NAME ? CONNECTOR_CREDENTIAL_VALUE : ""));
    const { connector, requests } = buildCon01(identity, { options: { secrets: { getSecret } satisfies SecretStore } });
    expect((await connector.listUsers(createRequestContext())).status).toBe("success");
    expect(getSecret).toHaveBeenCalledWith(CONNECTOR_CREDENTIAL_NAME);
    const tokenRequest = requests.find((request) => request.method === "POST");
    expect(new URLSearchParams(tokenRequest?.body).get("grant_type")).toBe("client_credentials");
    expect(requests.find((request) => request.method === "GET")?.headers.authorization).toMatch(/^Bearer eyJ/);
  });

  it("asks for a token once for several calls", async () => {
    const { connector, requests } = buildCon01(identity);
    await connector.listUsers(createRequestContext());
    await connector.listGroups(createRequestContext());
    expect(requests.filter((request) => request.method === "POST")).toHaveLength(1);
  });

  it("a wrong credential fails as unauthorised, and its value is in no diagnostic or result", async () => {
    const wrong = "wrong-credential-value-for-the-test";
    const { connector, diagnostics } = buildCon01(identity, { options: { secrets: { getSecret: () => wrong } } });
    const result = await connector.listUsers(createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("unauthorised");
    const everything = JSON.stringify({ result, diagnostics });
    expect(everything).not.toContain(wrong);
    expect(everything).not.toContain(CONNECTOR_CREDENTIAL_VALUE);
  });

  it("a 401 from the directory gets a new service token once, then fails without retrying", async () => {
    const real = createHttpClient(certificate());
    let directoryCalls = 0;
    let tokenCalls = 0;
    const http: HttpClient = async (outgoing) => {
      if (outgoing.method === "POST") tokenCalls += 1;
      else directoryCalls += 1;
      if (outgoing.method === "GET") {
        return { status: 401, headers: {}, text: JSON.stringify({ error: { code: "InvalidAuthenticationToken", message: "x" } }) };
      }
      return real(outgoing);
    };
    const connector = createDirectoryConnector({
      environment: "simulation", mode: "simulated", settings: testSettings(identity),
      secrets: { getSecret: () => CONNECTOR_CREDENTIAL_VALUE }, http, onDiagnostic: () => {},
    });
    const result = await connector.listUsers(createRequestContext());
    expect(result.status === "failure" && result.error.category).toBe("unauthorised");
    expect(tokenCalls).toBe(2);
    expect(directoryCalls).toBe(2);
  });
});
