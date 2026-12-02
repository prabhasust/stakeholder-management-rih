// The test-only target (FR-011, Clarification Q2): an intake for all 12 event types that records what it receives.
// It lets every event type be proven in F-043 while the mocks that will really receive them do not exist yet.
// It is not a backend mock and never stands in as evidence.
import { EVENT_TYPES, type EngineEvent, type EventType } from "../shared/engine-event";
import type { EngineIntakeRegistry, IntakeReply } from "../shared/engine-intake-registry";
import { JobTriggerRegistry } from "./target-map";

export interface ReceivedEvent {
  eventType: EventType;
  action?: string;
  simulatedTime: string;
  details: Record<string, string | number>;
  /** The persona of the mock run the event arrived on: who acted, as far as the target can tell. */
  personaId?: string;
  personIds: string[];
  itemIds: string[];
  requestIdentifier: string;
}

/** How a test makes the target misbehave for one event type. */
export type TargetBehaviour =
  | { outcome: "accept" }
  | { outcome: "refuse"; reason?: string }
  | { outcome: "error" }
  | { outcome: "delay"; milliseconds: number };

export const TEST_ONLY_SYSTEM = "test-only-target";
const SAMPLE_JOB = "sample-job";

export class TestOnlyTarget {
  public received: ReceivedEvent[] = [];
  /** Jobs a `tick` can trigger in the test-only profile. */
  public readonly jobs = new JobTriggerRegistry();
  private readonly behaviours = new Map<EventType, TargetBehaviour>();

  public constructor() {
    this.jobs.register(SAMPLE_JOB);
  }

  public behave(eventType: EventType, behaviour: TargetBehaviour): void {
    this.behaviours.set(eventType, behaviour);
  }

  /** Back to accepting everything and remembering nothing. */
  public reset(): void {
    this.received = [];
    this.behaviours.clear();
  }

  public record(event: EngineEvent, personaId?: string): void {
    this.received.push({
      eventType: event.eventType,
      ...(event.action ? { action: event.action } : {}),
      simulatedTime: event.simulatedTime,
      details: { ...event.details },
      personaId,
      personIds: [...new Set(event.people.map((person) => person.personId))],
      itemIds: event.items.map((item) => item.itemId),
      requestIdentifier: event.requestIdentifier,
    });
  }

  /** Registers an intake for each of the 12 event types for the test-only target's mock runs. */
  public registerWith(registry: EngineIntakeRegistry): void {
    for (const eventType of EVENT_TYPES) {
      registry.register(TEST_ONLY_SYSTEM, eventType, (event, context) => this.receive(event, context.personaId));
    }
  }

  private async receive(event: EngineEvent, personaId?: string): Promise<IntakeReply> {
    const behaviour = this.behaviours.get(event.eventType) ?? { outcome: "accept" };
    if (behaviour.outcome === "refuse") return { outcome: "refused", reason: behaviour.reason };
    if (behaviour.outcome === "error") throw new Error("The test-only target was told to fail.");
    if (behaviour.outcome === "delay") await new Promise((resolve) => setTimeout(resolve, behaviour.milliseconds));
    this.record(event, personaId);
    return { outcome: "accepted" };
  }
}
