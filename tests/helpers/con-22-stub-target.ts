// A scripted stand-in for CON-22's two targets (the token endpoint and the service), for the retry cases the mock
// cannot arrange: a chosen status on a chosen attempt, or no reply at all. Test code only.
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import type { AddressInfo } from "node:net";
import { createMessagingConnector, type MessagingConnectorOptions } from "../../connectors/azure-integration";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { MESSAGING_CREDENTIAL_NAME } from "./identity-mock-harness";

export interface StubCall {
  method: string;
  path: string;
  requestId: string;
  /** When it arrived, by the clock the test gave the stub. */
  at: number;
}

export type StubReply = { status: number; headers?: Record<string, string>; body?: string } | "silence";

export interface StubTarget {
  url: string;
  calls: StubCall[];
  /** What each call to the service gets, by the call and how many came before it. */
  script(reply: (call: StubCall, index: number) => StubReply): void;
  connector(overrides?: Partial<MessagingConnectorOptions>): ReturnType<typeof createMessagingConnector>;
  close(): Promise<void>;
}

export async function startStubTarget(clock: () => number = Date.now): Promise<StubTarget> {
  const files = createLocalCertificate();
  const certificatePem = readFileSync(files.certificatePath, "utf8");
  const calls: StubCall[] = [];
  let replyFor: (call: StubCall, index: number) => StubReply = () => ({ status: 201 });
  const server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem }, (request, response) => {
    if (request.url === "/token") {
      response.writeHead(200).end(JSON.stringify({ access_token: "test-only-token", expires_in: 3600 }));
      return;
    }
    const call: StubCall = {
      method: request.method ?? "", path: (request.url ?? "").split("?")[0],
      requestId: String(request.headers["x-ms-client-request-id"]), at: clock(),
    };
    const reply = replyFor(call, calls.push(call) - 1);
    request.resume();
    if (reply !== "silence") response.writeHead(reply.status, reply.headers).end(reply.body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    url,
    calls,
    script(reply) {
      replyFor = reply;
      calls.length = 0;
    },
    connector({ variables, ...options } = {}) {
      return createMessagingConnector({
        testOnlyApprovedClasses: ["general"],
        secrets: new LocalVaultStandIn({ [MESSAGING_CREDENTIAL_NAME]: "test-only-stub-value" }),
        trustedCertificatePem: certificatePem,
        ...options,
        variables: { CON22_SIMULATED_URL: url, CON22_TOKEN_URL: `${url}/token`, ...variables },
      });
    },
    close: () => new Promise<void>((resolve) => {
      server.closeAllConnections();
      server.close(() => resolve());
    }),
  };
}

/** A 201 reply to a Peek-Lock holding a well-formed hub message. */
export function lockedMessageReply(sequenceNumber: number, lockedUntil = new Date(Date.now() + 60_000)): StubReply {
  return {
    status: 201,
    headers: {
      "content-type": "application/json",
      BrokerProperties: JSON.stringify({
        MessageId: `MSG-STUB-${sequenceNumber}`, LockToken: "33333333-3333-4333-8333-333333333333", SequenceNumber: sequenceNumber,
        DeliveryCount: 1, EnqueuedTimeUtc: new Date().toUTCString(), LockedUntilUtc: lockedUntil.toUTCString(),
      }),
    },
    body: JSON.stringify({ eventKind: "risk_escalated", recordId: "TEST-RECORD-1", eventTime: "2026-12-01T00:00:00.000Z", scope: "hub-wide", sensitivity: "general" }),
  };
}
