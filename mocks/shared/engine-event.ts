// The envelope the scenario engine sends to a mock's intake (mock-control 1.1.0, FR-010, FR-011).
import { MOCK_CONTROL_EXTENSIONS_CONTRACT, validateAgainstContract } from "./contract-loader";

export const EVENT_TYPES = [
  "mail.send", "calendar.invite", "calendar.end", "teams.meeting", "user.action", "directory.change",
  "policy.publish", "identity.change", "pam.request", "probe.attempt", "fault.set", "tick",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface EngineEventPerson {
  role: "from" | "to" | "organiser" | "attendee" | "user" | "person" | "responder" | "approver";
  personId: string;
  address: string;
}

export interface EngineEventItem {
  itemId: string;
  dataClass: string;
  scope: string;
  sensitivity: "general" | "sensitive" | "restricted";
  simulatedMarking: true;
  /** The pack item's realInterfaceForm, unchanged (FR-010). */
  content: Record<string, unknown>;
}

export interface EngineEvent {
  requestIdentifier: string;
  scenarioRunId: string;
  stepIndex: number;
  eventType: EventType;
  action?: string;
  simulatedTime: string;
  people: EngineEventPerson[];
  items: EngineEventItem[];
  references?: { thread?: string; meeting?: string; request?: string };
  details?: Record<string, string | number>;
}

/** What the control view shows for an engine-played item: pack identifiers only (FR-016). */
export interface EngineEventReceipt {
  requestIdentifier: string;
  eventType: EventType;
  action?: string;
  simulatedTime: string;
  itemIds: string[];
  personIds: string[];
  origin: "scenario-engine";
}

/** Returns the event when it matches the 1.1.0 contract exactly, otherwise undefined. */
export function parseEngineEvent(value: unknown): EngineEvent | undefined {
  const errors = validateAgainstContract(MOCK_CONTROL_EXTENSIONS_CONTRACT, "EngineEvent", value);
  return errors.length === 0 ? value as EngineEvent : undefined;
}

export function receiptFor(event: EngineEvent, requestIdentifier: string): EngineEventReceipt {
  return {
    requestIdentifier,
    eventType: event.eventType,
    ...(event.action ? { action: event.action } : {}),
    simulatedTime: event.simulatedTime,
    itemIds: event.items.map((item) => item.itemId),
    personIds: [...new Set(event.people.map((person) => person.personId))],
    origin: "scenario-engine",
  };
}
