// Sends deliveries to the webhook entry point, signed with the test's own code, and starts a backend that holds only
// what that entry point needs, so a test can rotate the secret or break the inbox (F-041 T028).
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import type { SecretStore } from "../../connectors/shared/secret-store";
import { createInMemoryWebhookInbox, createInMemoryWebhookOutcomeStore } from "../../packages/saas-domain/in-memory-stores";
import type { SaasWebhookInbox } from "../../packages/saas-domain/ports";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { loadEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { createBackendServer } from "../../services/bff/src/server";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";
import { sendRequest } from "./identity-mock-harness";

export const delivery = (change: Record<string, unknown> = {}): Record<string, unknown> => ({
  eventId: `EVT-${randomUUID()}`, recordId: "SAAS-REC-001", changedAt: "2026-12-08T09:00:00Z", eventType: "record.changed", ...change,
});

export function signatureFor(secret: string, body: string, offsetSeconds = 0): string {
  const seconds = Math.floor(Date.now() / 1000) + offsetSeconds;
  return `t=${seconds},v1=${createHmac("sha256", secret).update(`${seconds}.${body}`).digest("hex")}`;
}

export interface Delivered {
  /** Overrides the correct signature; `null` sends none. */
  signature?: string | null;
  contentType?: string;
  requestId?: string;
}

export function postDelivery(address: string, certificate: Buffer, secret: string, body: string, options: Delivered = {}) {
  const signature = options.signature === undefined ? signatureFor(secret, body) : options.signature;
  return sendRequest(certificate, `${address}/webhooks/saas`, {
    method: "POST",
    headers: {
      "content-type": options.contentType ?? "application/json",
      ...(signature === null ? {} : { "srih-signature": signature }),
      ...(options.requestId ? { "x-request-id": options.requestId } : {}),
    },
    body,
  });
}

export async function startWebhookBackend(options: { secrets: SecretStore; inbox?: SaasWebhookInbox }) {
  const { certificatePath, keyPath } = createLocalCertificate();
  const certificate = readFileSync(certificatePath);
  const securityEvents = createInMemorySecurityEventOutbox();
  const inbox = options.inbox ?? createInMemoryWebhookInbox(createInMemoryWebhookOutcomeStore());
  const logLines: unknown[] = [];
  const unused = (): never => {
    throw new Error("The webhook entry point does not use this.");
  };
  const server = createBackendServer({
    profile: loadEnvironmentProfile("tests/fixtures/environment-profiles/simulated.json"),
    tls: { cert: certificate, key: readFileSync(keyPath) },
    authLog: { write: (entry) => logLines.push(entry) },
    membership: { record: unused, clock: { now: () => new Date() }, maxAgeMinutes: 5 },
    securityEvents,
    saas: {
      gate: { checkTarget: unused, filter: unused },
      product: { sendRecord: unused, readChangedRecords: unused, health: unused },
      sources: { read: unused },
      requests: { put: unused, get: unused, listPending: unused },
      webhook: { inbox, secrets: options.secrets },
    },
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    address,
    certificate,
    inbox,
    logLines,
    events: async () => (await securityEvents.listDue(new Date(8.64e15))).map((entry) => entry.event),
    close: () => new Promise<void>((resolve) => {
      server.closeAllConnections();
      server.close(() => resolve());
    }),
  };
}
