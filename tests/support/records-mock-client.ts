// Starts the records mock on a loopback HTTPS port and calls it as a seeded user (F-005 tests).
// The mock is called directly here, never through CON-08, so a connector bug cannot hide a mock bug.
import { randomUUID } from "node:crypto";
import { request as httpsRequest } from "node:https";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { createRecordStoreMock, type RecordStoreMock, type RecordStoreRun } from "../../mocks/record-store/server";
import { MockRunManager } from "../../mocks/shared/run-manager";

export interface MockReply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  // Tests read fields off the parsed JSON, and its shape differs per endpoint.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
}

export interface CallOptions {
  body?: unknown;
  headers?: Record<string, string>;
  /** Replaces the bearer credential, for the refusal tests. */
  credential?: string;
}

export interface RunningRecordsMock {
  mock: RecordStoreMock;
  manager: MockRunManager;
  run: RecordStoreRun;
  baseUrl: string;
  /** The throw-away certificate, so a connector under test can trust this one server. */
  certificatePem: string;
  call(userId: string | undefined, method: string, path: string, options?: CallOptions): Promise<MockReply>;
  setFault(mode: FaultMode): void;
  close(): Promise<void>;
}

export interface StartOptions {
  simulationNow?: Date;
  /** The slow fault mode waits 10 s; tests shorten it so they do not. */
  slowDelayMilliseconds?: number;
  /** The throttled fault's `Retry-After` in seconds; the default is 30, which is the whole call budget of the connector. */
  retryAfterSeconds?: number;
  minTlsVersion?: "TLSv1.2" | "TLSv1.3";
  /** F-006: the mode the mock stands in for; the service persona's token works in `simulated` only. */
  mode?: "simulated" | "sandbox";
}

export const API = "/api/data/v9.2";
export const SEARCH = "/api/search/v2.0/query";

export async function startRecordsMock(options: StartOptions = {}): Promise<RunningRecordsMock> {
  const manager = new MockRunManager();
  const mock = createRecordStoreMock({
    manager, slowDelayMilliseconds: options.slowDelayMilliseconds, retryAfterSeconds: options.retryAfterSeconds, mode: options.mode,
  });
  const run = mock.createRun("SEED-USER-004", options.simulationNow);
  const listening = await mock.listen(0);

  return {
    mock,
    manager,
    run,
    baseUrl: listening.url,
    certificatePem: listening.certificatePem,
    setFault: (mode) => { manager.setFault(run.runId, mode); },
    close: () => listening.close(),
    call(userId, method, path, callOptions = {}) {
      const bearer = callOptions.credential ?? (userId ? run.tokens[userId] : undefined);
      const payload = callOptions.body === undefined ? undefined : JSON.stringify(callOptions.body);
      return new Promise<MockReply>((resolve, reject) => {
        const req = httpsRequest(`${listening.url}${path}`, {
          method,
          ca: listening.certificatePem,
          minVersion: options.minTlsVersion,
          headers: {
            ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
            "x-ms-client-request-id": randomUUID(),
            ...(payload ? { "content-type": "application/json", "content-length": Buffer.byteLength(payload) } : {}),
            ...callOptions.headers,
          },
        }, (response) => {
          const chunks: Buffer[] = [];
          response.on("data", (chunk: Buffer) => chunks.push(chunk));
          response.on("end", () => {
            const text = Buffer.concat(chunks).toString("utf8");
            let body: unknown = text;
            try { body = text ? JSON.parse(text) : undefined; } catch { /* leave as text */ }
            resolve({ status: response.statusCode ?? 0, headers: response.headers, body });
          });
        });
        req.on("error", reject);
        if (payload) req.write(payload);
        req.end();
      });
    },
  };
}

/** The seeded row of one itemId, as the seed holds it. */
export function seededRow(records: readonly { itemId: string; mockSeedForm: Record<string, unknown> }[], itemId: string): Record<string, unknown> {
  const record = records.find((candidate) => candidate.itemId === itemId);
  if (!record) throw new Error(`No seed item ${itemId}`);
  return record.mockSeedForm;
}
