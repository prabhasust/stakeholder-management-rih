// Unit tests for the engine intake registry: FR-011, Clarification Q2.
import { describe, expect, it } from "vitest";
import { EngineIntakeRegistry, handleEngineEvent } from "../../mocks/shared/engine-intake-registry";
import type { EngineEvent } from "../../mocks/shared/engine-event";
import { buildEngineEvent } from "../helpers/mock-control-harness";

const event = buildEngineEvent() as unknown as EngineEvent;

describe("F-043 engine intake registry", () => {
  it("FR-011 passes the event to the registered handler and its reply becomes the intake response", async () => {
    const registry = new EngineIntakeRegistry();
    const received: EngineEvent[] = [];
    registry.register("SYS-002", "mail.send", (incoming) => { received.push(incoming); return { outcome: "accepted" }; });

    const reply = await handleEngineEvent(registry, { runId: "run-a", systemId: "SYS-002", event });

    expect(received).toEqual([event]);
    expect(reply).toEqual({ status: 202, body: { requestIdentifier: event.requestIdentifier, outcome: "accepted" } });
  });

  it("FR-011 tells the handler which run, system and persona it is acting for", async () => {
    const registry = new EngineIntakeRegistry();
    const contexts: unknown[] = [];
    registry.register("SYS-002", "mail.send", (_incoming, context) => { contexts.push(context); return { outcome: "accepted" }; });

    await handleEngineEvent(registry, { runId: "run-a", systemId: "SYS-002", personaId: "MOCK-PERSON-005", event });

    expect(contexts).toEqual([{ runId: "run-a", systemId: "SYS-002", personaId: "MOCK-PERSON-005" }]);
  });

  it("FR-011 waits for a handler that answers late", async () => {
    const registry = new EngineIntakeRegistry();
    registry.register("SYS-002", "mail.send", () => new Promise((resolve) => setTimeout(() => resolve({ outcome: "accepted" }), 20)));
    expect((await handleEngineEvent(registry, { runId: "run-a", systemId: "SYS-002", event })).status).toBe(202);
  });

  it("FR-011 answers 501 not_supported for an unregistered system and event type pair", async () => {
    const registry = new EngineIntakeRegistry();
    registry.register("SYS-002", "mail.send", () => ({ outcome: "accepted" }));

    expect((await handleEngineEvent(registry, { runId: "run-a", systemId: "SYS-003", event })).status).toBe(501);
    const otherType = { ...event, eventType: "calendar.invite" } as EngineEvent;
    const reply = await handleEngineEvent(registry, { runId: "run-a", systemId: "SYS-002", event: otherType });
    expect(reply).toEqual({ status: 501, body: { category: "not_supported", retryable: false } });
  });

  it("FR-011 answers 422 event_refused when the handler refuses, with a short reason code", async () => {
    const registry = new EngineIntakeRegistry();
    registry.register("SYS-002", "mail.send", () => ({ outcome: "refused", reason: "meeting-not-held" }));

    const reply = await handleEngineEvent(registry, { runId: "run-a", systemId: "SYS-002", event });

    expect(reply).toEqual({ status: 422, body: { category: "event_refused", retryable: false, reason: "meeting-not-held" } });
  });

  it("FR-011 answers 500 when the handler throws, without repeating the message", async () => {
    const registry = new EngineIntakeRegistry();
    registry.register("SYS-002", "mail.send", () => { throw new Error("secret detail"); });

    const reply = await handleEngineEvent(registry, { runId: "run-a", systemId: "SYS-002", event });

    expect(reply.status).toBe(500);
    expect(JSON.stringify(reply.body)).not.toContain("secret detail");
  });

  it("FR-011 clearing a run removes only the registrations made for that run", () => {
    const registry = new EngineIntakeRegistry();
    const accept = () => ({ outcome: "accepted" as const });
    registry.register("SYS-002", "mail.send", accept);
    registry.register("SYS-021", "calendar.end", accept, "run-a");
    registry.register("SYS-021", "calendar.end", accept, "run-b");

    registry.clearRun("run-a");

    expect(registry.find("run-a", "SYS-021", "calendar.end")).toBeUndefined();
    expect(registry.find("run-b", "SYS-021", "calendar.end")).toBe(accept);
    expect(registry.find("run-a", "SYS-002", "mail.send")).toBe(accept);
  });
});
