// The engine's side of the mock-control API (F-002 operations plus the 1.1.0 extensions of ADR-002). Loopback only:
// the base URL is checked when the client is built.
import { randomUUID } from "node:crypto";
import { assertLoopbackUrl } from "./environment-guard";
import type { EngineEvent } from "../shared/engine-event";
import { isSeedlessBackend } from "../shared/run-manager";

export interface MockRunHandle {
  runId: string;
  credential: string;
  personaId: string;
  systemId: string;
}

export type ClockReply = { ok: true } | { ok: false; reason: string };
export type EventReply = { status: number; body: Record<string, unknown> } | "timeout";

const ENGINE_CREDENTIAL = "MOCK-TOKEN-scenario-engine";
const DEFAULT_TIMEOUT_MS = 15_000;

export class MockControlClient {
  public constructor(private readonly baseUrl: string) {
    assertLoopbackUrl("mockControlUrl", baseUrl);
  }

  private async call(
    method: string, path: string, credential: string, body: unknown, requestIdentifier: string, timeoutMs: number,
  ): Promise<{ status: number; body: Record<string, unknown> } | "timeout"> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: { authorization: `Bearer ${credential}`, "content-type": "application/json", "x-request-id": requestIdentifier },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) as Record<string, unknown> : {} };
    } catch {
      return "timeout";
    }
  }

  /** A run for one persona on one seed, or undefined when the mock has no such seed. */
  public async createRun(personaId: string, seedName: string, systemId: string): Promise<MockRunHandle | undefined> {
    // F-009 (T046): the monitoring and privileged access mocks have no seed (F-008 D-Q11), so their runs are made
    // seedless, as F-008's own tests make them. Every other system gets a run on its seed, as before.
    const reply = isSeedlessBackend(seedName)
      ? await this.call("POST", "/v1/seedless-mock-runs", ENGINE_CREDENTIAL, { personaId, backend: seedName }, randomUUID(), DEFAULT_TIMEOUT_MS)
      : await this.call("POST", "/v1/mock-runs", ENGINE_CREDENTIAL, { personaId, seedName }, randomUUID(), DEFAULT_TIMEOUT_MS);
    if (reply === "timeout" || reply.status !== 201) return undefined;
    return { runId: reply.body.runId as string, credential: reply.body.credential as string, personaId, systemId };
  }

  public async setClock(handle: MockRunHandle, simulatedTime: string, rate: number): Promise<ClockReply> {
    const reply = await this.call("PUT", `/v1/mock-runs/${handle.runId}/clock`, handle.credential, { simulatedTime, rate }, randomUUID(), DEFAULT_TIMEOUT_MS);
    if (reply !== "timeout" && reply.status === 204) return { ok: true };
    if (reply !== "timeout" && reply.body.reason === "time-backwards") return { ok: false, reason: "time-backwards" };
    // The mock's own limit (100 calls to one operation a minute) is reported as it is, never hidden by waiting.
    return { ok: false, reason: reply !== "timeout" && reply.status === 429 ? "rate-limited" : "clock-refused" };
  }

  public async setFault(handle: MockRunHandle, mode: string, requestIdentifier: string = randomUUID()): Promise<boolean> {
    const reply = await this.call("PUT", `/v1/mock-runs/${handle.runId}/fault`, handle.credential, { mode }, requestIdentifier, DEFAULT_TIMEOUT_MS);
    return reply !== "timeout" && reply.status === 204;
  }

  public async reset(handle: MockRunHandle): Promise<boolean> {
    const reply = await this.call("POST", `/v1/mock-runs/${handle.runId}/reset`, handle.credential, undefined, randomUUID(), DEFAULT_TIMEOUT_MS);
    return reply !== "timeout" && reply.status === 204;
  }

  public async postEvent(handle: MockRunHandle, event: EngineEvent, timeoutMs: number): Promise<EventReply> {
    return this.call("POST", `/v1/mock-runs/${handle.runId}/engine-events`, handle.credential, event, event.requestIdentifier, timeoutMs);
  }
}
