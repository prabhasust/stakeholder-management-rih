// CON-22's token and client modules (F-040 FR-002, FR-006, FR-012, NFR-001): a token per audience, the request a call
// is made of, no redirect followed, and the category of each status in the port contract's case table.
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { httpsAttempt, serviceBusRequest } from "../../connectors/azure-integration/service-bus-client";
import { createServiceTokens } from "../../connectors/azure-integration/service-token";
import { failureOfStatus } from "../../connectors/azure-integration/vendor-errors";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { LOGIC_APPS, SERVICE_BUS, startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { tokenUrlOf } from "../helpers/con-22-connector";
import { MESSAGING_CREDENTIAL_NAME, MESSAGING_CREDENTIAL_VALUE } from "../helpers/identity-mock-harness";

describe("t026 CON-22's own token", () => {
  let harness: MessagingHarness;
  beforeAll(async () => { harness = await startMessagingHarness(); }, 60_000);
  afterAll(async () => { await harness?.close(); });

  function tokens(changes: { credential?: string; tokenUrl?: string } = {}) {
    const reads: string[] = [];
    const vault = new LocalVaultStandIn({ [MESSAGING_CREDENTIAL_NAME]: changes.credential ?? MESSAGING_CREDENTIAL_VALUE });
    const source = createServiceTokens({
      settings: { mode: "simulated", tokenUrl: changes.tokenUrl ?? tokenUrlOf(harness), clientId: "srih-sim-messaging", credentialName: MESSAGING_CREDENTIAL_NAME },
      secrets: { getSecret: (name) => { reads.push(name); return vault.getSecret(name); } },
      transport: { minimumTls: "TLSv1.2", trustedCertificatePem: harness.certificatePem, attemptTimeoutMilliseconds: 3000 },
    });
    return { source, reads };
  }
  const audienceOf = (token: string) => (JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()) as { aud: string }).aud;

  it("asks once for each audience and keeps the answer", async () => {
    const { source, reads } = tokens();
    const first = await source.tokenFor(SERVICE_BUS);
    const again = await source.tokenFor(SERVICE_BUS);
    const workflow = await source.tokenFor(LOGIC_APPS);
    expect(first.ok && again.ok && workflow.ok).toBe(true);
    if (!first.ok || !again.ok || !workflow.ok) return;
    expect(again.value).toBe(first.value);
    expect([audienceOf(first.value), audienceOf(workflow.value)]).toEqual([SERVICE_BUS, LOGIC_APPS]);
    expect(reads).toEqual([MESSAGING_CREDENTIAL_NAME, MESSAGING_CREDENTIAL_NAME]);
  });

  it("is unauthorised when the endpoint refuses the credential", async () => {
    const { source } = tokens({ credential: "test-only-wrong-value" });
    expect(await source.tokenFor(SERVICE_BUS)).toMatchObject({ ok: false, category: "unauthorised" });
  });

  it("is unavailable when the endpoint cannot be reached", async () => {
    const { source } = tokens({ tokenUrl: "https://127.0.0.1:1/token" });
    expect(await source.tokenFor(SERVICE_BUS)).toMatchObject({ ok: false, category: "unavailable" });
  });
});

describe("t026 one request to the service", () => {
  const seen: Array<{ url: string; requestId?: string; authorization?: string }> = [];
  let server: Server;
  let certificatePem: string;
  let origin: string;
  beforeAll(async () => {
    const files = createLocalCertificate();
    certificatePem = readFileSync(files.certificatePath, "utf8");
    server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem }, (request, response) => {
      seen.push({ url: request.url ?? "", requestId: request.headers["x-ms-client-request-id"] as string, authorization: request.headers.authorization });
      response.writeHead(302, { location: "/elsewhere" }).end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    origin = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  }, 60_000);
  afterAll(() => { server.closeAllConnections(); server.close(); });

  it("carries the token and the request id, and follows no redirect", async () => {
    const attempt = serviceBusRequest({ baseUrl: origin, method: "POST", path: "/q/messages/head", token: "test-only-token", requestId: "request-1" });
    const reply = await httpsAttempt(attempt, { minimumTls: "TLSv1.2", trustedCertificatePem: certificatePem, attemptTimeoutMilliseconds: 3000 });
    expect(reply.status).toBe(302);
    expect(seen).toEqual([{ url: "/q/messages/head?api-version=2017-04", requestId: "request-1", authorization: "Bearer test-only-token" }]);
  });
});

describe("t026 each status has one category", () => {
  it.each([
    [400, "bad_data", undefined], [401, "unauthorised", undefined], [403, "forbidden", undefined], [404, "not_found", undefined],
    [410, "conflict", "lock_lost"], [413, "bad_data", undefined], [429, "throttled", undefined], [500, "unavailable", undefined],
    [502, "unavailable", undefined], [503, "unavailable", undefined], [504, "unavailable", undefined],
    [302, "unavailable", undefined], [418, "unavailable", undefined],
  ])("%i is %s", (status, category, reason) => {
    expect(failureOfStatus(status)).toMatchObject({ ok: false, category, ...(reason ? { reason } : {}) });
  });

  it("keeps the wait a 429 asks for", () => {
    expect(failureOfStatus(429, "30").retryAfterMilliseconds).toBe(30_000);
  });
});
