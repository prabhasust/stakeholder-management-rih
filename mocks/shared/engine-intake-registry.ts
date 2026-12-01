// Engine intake registry (FR-011, Clarification Q2, ADR-002, ADR-003).
// Each feature that builds a mock registers, in one known place, what that mock does with each engine event.
import type { EngineEvent, EventType } from "./engine-event";

export type IntakeReply = { outcome: "accepted" } | { outcome: "refused"; reason?: string };

export interface IntakeContext {
  runId: string;
  systemId: string;
  /** The persona the mock run was created for: who is acting, as far as the target can tell. */
  personaId?: string;
}

/** A handler may answer at once or later; a test target uses a late answer to stand in for a slow service. */
export type IntakeHandler = (event: EngineEvent, context: IntakeContext) => IntakeReply | Promise<IntakeReply>;

export interface IntakeResponse {
  status: 202 | 422 | 500 | 501;
  body: Record<string, unknown>;
}

const EVERY_RUN = "*";
const SHORT_CODE = /^[a-z0-9-]{1,64}$/;

/** A plain map from (system, event type) to a handler, with optional registrations for one run only. */
export class EngineIntakeRegistry {
  private readonly handlers = new Map<string, IntakeHandler>();

  /** Without `runId` the handler serves every run and survives a reset; with one it is cleared with that run. */
  public register(systemId: string, eventType: EventType, handler: IntakeHandler, runId = EVERY_RUN): void {
    this.handlers.set(this.key(runId, systemId, eventType), handler);
  }

  public find(runId: string, systemId: string, eventType: EventType): IntakeHandler | undefined {
    return this.handlers.get(this.key(runId, systemId, eventType))
      ?? this.handlers.get(this.key(EVERY_RUN, systemId, eventType));
  }

  public clearRun(runId: string): void {
    for (const key of this.handlers.keys()) {
      if (key.startsWith(`${runId}|`)) this.handlers.delete(key);
    }
  }

  private key(runId: string, systemId: string, eventType: EventType): string {
    return `${runId}|${systemId}|${eventType}`;
  }
}

/** The registry the mock-control server uses unless a test hands it its own. */
export const sharedIntakeRegistry = new EngineIntakeRegistry();

/** Finds the handler and turns its reply into the HTTP status and body the engine sees. */
export async function handleEngineEvent(
  registry: EngineIntakeRegistry,
  input: { runId: string; systemId: string; personaId?: string; event: EngineEvent },
): Promise<IntakeResponse> {
  const handler = registry.find(input.runId, input.systemId, input.event.eventType);
  if (!handler) return { status: 501, body: { category: "not_supported", retryable: false } };
  try {
    const reply = await handler(input.event, { runId: input.runId, systemId: input.systemId, personaId: input.personaId });
    if (reply.outcome === "accepted") {
      return { status: 202, body: { requestIdentifier: input.event.requestIdentifier, outcome: "accepted" } };
    }
    const reason = reply.reason && SHORT_CODE.test(reply.reason) ? { reason: reply.reason } : {};
    return { status: 422, body: { category: "event_refused", retryable: false, ...reason } };
  } catch {
    // The message is dropped on purpose: a handler's error text could carry item content.
    return { status: 500, body: { category: "unavailable", retryable: true } };
  }
}
