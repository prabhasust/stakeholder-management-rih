// The job-control relay world (T032): F-012's real background service (tests/support/background-harness.ts) behind a
// recording proxy, and the F-009 change world's backend relaying to it. The proxy is the background service's door:
// every request that arrives is recorded with the reply it got, so "0 requests" means nothing arrived.
// In simulation F-012 accepts a persona's mock bearer, so the relay's `tokenFor` asks F-012's mock-token verifier for
// one carrying the confirmed groups, as the local landscape does. Synthetic data only.
import { createServer, request as httpRequest, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { createJobActionDecision, type ConfirmedCaller, type RelayLogLine } from "../../services/bff/src/job-control/relay";
import type { TestResponse } from "../helpers/identity-mock-harness";
import { startServiceHarness, type ServiceHarness } from "./background-harness";
import { JOB_ID } from "./background-helpers";
import { startChangeWorld, type ChangeRecord, type ChangeWorld } from "./f009-change-world";
import { seededSettingsStore } from "./seeded-access-settings";

export const RELAY = "/api/job-control/v1";

export interface Arrival { method: string; path: string; headers: IncomingHttpHeaders; status: number; body: string; retryAfter?: string }

async function startRecordingProxy(target: string): Promise<{ url: string; arrivals: Arrival[]; close(): Promise<void> }> {
  const arrivals: Arrival[] = [];
  const targetUrl = new URL(target);
  const server: Server = createServer((incoming, outgoing) => {
    const chunks: Buffer[] = [];
    incoming.on("data", (chunk: Buffer) => chunks.push(chunk));
    incoming.on("end", () => {
      const forwarded = httpRequest({
        host: targetUrl.hostname, port: targetUrl.port, method: incoming.method, path: incoming.url, headers: incoming.headers,
      }, (reply) => {
        const replyChunks: Buffer[] = [];
        reply.on("data", (chunk: Buffer) => replyChunks.push(chunk));
        reply.on("end", () => {
          const body = Buffer.concat(replyChunks).toString("utf8");
          const retryAfter = reply.headers["retry-after"];
          arrivals.push({
            method: incoming.method ?? "", path: incoming.url ?? "", headers: incoming.headers, status: reply.statusCode ?? 0, body,
            ...(typeof retryAfter === "string" ? { retryAfter } : {}),
          });
          outgoing.writeHead(reply.statusCode ?? 502, reply.headers);
          outgoing.end(body);
        });
      });
      forwarded.end(Buffer.concat(chunks));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    arrivals,
    close: () => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }),
  };
}

export interface RelayWorld {
  world: ChangeWorld;
  background: ServiceHarness;
  /** Every request that reached the background service, with its reply. */
  arrivals: Arrival[];
  /** Every identity `tokenFor` gave, with the caller it was asked for. */
  identities: Array<{ caller: ConfirmedCaller; token: string }>;
  relayLog: RelayLogLine[];
  close(): Promise<void>;
}

export interface RelayWorldOptions {
  /** Removes `jobControl` from the profile: the relay routes are then not registered. */
  withoutJobControl?: boolean;
  /** F-012's own rate limit for job control, to make it answer 429. */
  rateLimitPerMinute?: number;
}

/** Starts F-012, the proxy and the change world, and takes the baseline directory read at minute 0. */
export async function startRelayWorld(changes: ChangeRecord[], options: RelayWorldOptions = {}): Promise<RelayWorld> {
  const background = await startServiceHarness({ rateLimitPerMinute: options.rateLimitPerMinute });
  const proxy = await startRecordingProxy(background.baseUrl);
  const identities: RelayWorld["identities"] = [];
  const relayLog: RelayLogLine[] = [];
  // One identity per caller and confirmed groups, kept for reuse as an on-behalf-of token is kept for its life.
  const issued = new Map<string, string>();
  const world = await startChangeWorld({
    changes,
    jobControlBaseUrl: options.withoutJobControl ? null : proxy.url,
    jobControl: {
      mayTakeJobAction: createJobActionDecision(seededSettingsStore()),
      tokenFor: async (caller) => {
        // The persona follows the confirmed roles: F-012's allowed person callers (data-model §11).
        const persona = caller.roles.includes("hub_administrator") ? "hub-administrator" : "ust-support";
        const key = `${caller.oid}|${[...caller.confirmedGroups].sort().join(",")}`;
        const token = issued.get(key) ?? background.verifier.issueToken(persona, caller.oid, caller.confirmedGroups);
        issued.set(key, token);
        identities.push({ caller, token });
        return token;
      },
      log: (line) => relayLog.push(line),
    },
  });
  world.at(0);
  const baseline = await world.pickup.runNow();
  if (baseline.kind !== "succeeded") throw new Error("The baseline directory read failed.");
  return {
    world, background, arrivals: proxy.arrivals, identities, relayLog,
    close: async () => { await world.close(); await proxy.close(); await background.stop(); },
  };
}

export interface SentRelay { reply: TestResponse; requestId: string; idempotencyKey?: string }

/** Sends one relay request: a bearer token, a fresh request id, an Idempotency-Key on POST, and a JSON body when given. */
export async function relay(
  started: RelayWorld, method: "GET" | "POST", path: string, token: string,
  options: { body?: unknown; idempotencyKey?: string | null; headers?: Record<string, string> } = {},
): Promise<SentRelay> {
  const requestId = randomUUID();
  const headers: Record<string, string> = { authorization: `Bearer ${token}`, "x-request-id": requestId, ...options.headers };
  if (method === "POST" && options.idempotencyKey !== null) headers["idempotency-key"] = options.idempotencyKey ?? randomUUID();
  if (options.body !== undefined) headers["content-type"] = "application/json";
  const reply = await started.world.backend.request(`${RELAY}${path}`, {
    method, headers, body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  return { reply, requestId, idempotencyKey: headers["idempotency-key"] };
}

export const DISCARD_REASON_TEXT = "Synthetic discard reason text";

/** The three job-control actions the F-006 job-action decision guards (data-model §11). */
export function actionsOn(itemRef: string) {
  return [
    { name: "manual trigger", method: "POST" as const, path: `/jobs/${JOB_ID}/runs`, body: undefined as unknown },
    { name: "send-back", method: "POST" as const, path: `/held-aside-items/${encodeURIComponent(itemRef)}/send-back`, body: undefined as unknown },
    { name: "discard", method: "POST" as const, path: `/held-aside-items/${encodeURIComponent(itemRef)}/discard`, body: { reasonCategory: "other", reason: DISCARD_REASON_TEXT } as unknown },
  ];
}

/** The read routes guarded by the role check (hub_administrator or support_admin). */
export const READS = ["/jobs", `/jobs/${JOB_ID}/runs`, "/held-aside-items"];
