// Starts the SaaS mock on its own, on a free loopback port, with made-up test credentials (F-041 T008, T009).
import { randomUUID } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createSaasProductMock, type SaasMockOptions, type SaasProductMock } from "../../mocks/saas-product/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { sendRequest } from "./identity-mock-harness";
import { saasSeed, type SaasSeed } from "./saas-seed-file";

export const TEST_SERVICE_KEY = "test-only-saas-service-key-0000000000000000";
export const TEST_WEBHOOK_SECRET = "test-only-saas-webhook-secret-000000000000";
export const EVERYTHING = "2000-01-01T00:00:00Z";

export interface SaasMockHarness {
  mock: SaasProductMock;
  manager: MockRunManager;
  runId: string;
  url: string;
  certificate: Buffer;
  /** A call with the right key unless `headers` says otherwise. */
  call(path: string, options?: { method?: string; headers?: Record<string, string>; body?: unknown }): ReturnType<typeof sendRequest>;
  offer(body: unknown, idempotencyKey?: string): ReturnType<typeof sendRequest>;
  readPage(query?: string): ReturnType<typeof sendRequest>;
  close(): Promise<void>;
}

export async function startSaasMock(
  options: Partial<SaasMockOptions> = {},
  run: { simulationNow?: Date } = {},
): Promise<SaasMockHarness> {
  const manager = new MockRunManager();
  const mock = createSaasProductMock({ manager, serviceKey: TEST_SERVICE_KEY, webhookSecret: TEST_WEBHOOK_SECRET, ...options });
  const { runId } = mock.createRun(run);
  const listening = await mock.listen(0);
  const certificate = Buffer.from(listening.certificatePem);
  const call: SaasMockHarness["call"] = (path, request = {}) => sendRequest(certificate, `${listening.url}${path}`, {
    method: request.method,
    headers: request.headers ?? { "x-api-key": TEST_SERVICE_KEY, "x-request-id": randomUUID(), "content-type": "application/json" },
    body: request.body === undefined ? undefined : JSON.stringify(request.body),
  });
  return {
    mock, manager, runId, url: listening.url, certificate, call,
    offer: (body, idempotencyKey = randomUUID()) => call("/saas/records", {
      method: "POST", body,
      headers: { "x-api-key": TEST_SERVICE_KEY, "x-request-id": randomUUID(), "content-type": "application/json", "idempotency-key": idempotencyKey },
    }),
    readPage: (query = `changedSince=${encodeURIComponent(EVERYTHING)}&pageSize=100`) => call(`/saas/records?${query}`),
    close: listening.close,
  };
}

/** A seeds folder holding a changed copy of the SaaS seed; the committed seed is not touched. */
export function seedFolderWith(change: (seed: SaasSeed) => void): string {
  const seed = saasSeed();
  change(seed);
  const folder = mkdtempSync(join(tmpdir(), "saas-seed-"));
  writeFileSync(join(folder, "sys-017.json"), JSON.stringify(seed));
  return folder;
}
