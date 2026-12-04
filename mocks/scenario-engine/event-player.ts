// Playing one step: building the engine event from pack items and sending it (FR-005, FR-010, FR-011, FR-012).
// The content of an item is its realInterfaceForm, unchanged, with its simulated-data footer and marking.
import type { EngineEvent, EngineEventItem, EngineEventPerson } from "../shared/engine-event";
import { resolveAction } from "./event-catalogue";
import { playAsGovernment } from "./government-side";
import type { EventReply, MockControlClient, MockRunHandle } from "./mock-control-client";
import { resolveStepTime } from "./scenario-time";
import type { ScenarioContext } from "./scenario-validator";
import type { EventOutcome, ScenarioStep } from "./types";

/** Which step field holds which role, in the order the people appear in the event. */
const ROLE_FIELDS: Array<[EngineEventPerson["role"], keyof ScenarioStep]> = [
  ["from", "from"], ["to", "to"], ["organiser", "organiser"], ["attendee", "attendees"],
  ["user", "user"], ["person", "person"], ["responder", "responder"], ["approver", "approver"],
];

// `change`: F-009 CR-F009-05, the change id of an `identity.change` `planned` step.
const DETAIL_FIELDS = ["host_side", "scope", "reason", "minutes", "job", "service", "change"] as const;

export interface BuildEventInput {
  step: ScenarioStep;
  stepIndex: number;
  scenarioRunId: string;
  simulatedTime: string;
  requestIdentifier: string;
  context: ScenarioContext;
  /** Request identifier of each earlier step that has an id, so a reply can name the thread it joins. */
  references: Record<string, string>;
  today: Date;
}

function peopleOf(step: ScenarioStep, context: ScenarioContext): EngineEventPerson[] {
  return ROLE_FIELDS.flatMap(([role, field]) => {
    const value = step[field];
    const addresses = typeof value === "string" ? [value] : Array.isArray(value) ? value : [];
    return addresses.flatMap((address) => {
      const person = context.peopleByAddress.get(address);
      return person ? [{ role, personId: person.personId, address }] : [];
    });
  });
}

function itemsOf(step: ScenarioStep, context: ScenarioContext): EngineEventItem[] {
  const ids = [...(step.item === undefined ? [] : [step.item]), ...(step.attachments ?? [])];
  return ids.flatMap((itemId) => {
    const item = context.items.get(itemId);
    if (!item) return [];
    return [{
      itemId, dataClass: item.dataClass ?? "general", scope: item.scope, sensitivity: item.sensitivity,
      simulatedMarking: true as const, content: item.realInterfaceForm,
    }];
  });
}

function detailsOf(step: ScenarioStep, today: Date): Record<string, string | number> {
  const details: Record<string, string | number> = {};
  for (const field of DETAIL_FIELDS) {
    const value = step[field];
    if (value !== undefined) details[field] = value;
  }
  // A closing or new time is sent as a date: the target never needs to know the scenario's weekday notation.
  if (step.closes_at !== undefined) details.closes_at = resolveStepTime(step.closes_at, today, { allowWeeks: true }).iso;
  if (step.new_at !== undefined) details.new_at = resolveStepTime(step.new_at, today, { allowWeeks: true }).iso;
  return details;
}

export function buildEngineEvent(input: BuildEventInput): EngineEvent {
  const { step } = input;
  // A government-side event is played by an official; the validator has checked this already, and it is checked again here
  // so that no path can play a government event as anyone else (FR-022).
  playAsGovernment(step, input.stepIndex, input.context, input.references);
  const action = resolveAction(step.event, step.action);
  const references = Object.fromEntries(
    (["thread", "meeting", "request"] as const).flatMap((field) => {
      const referenced = step[field];
      return referenced !== undefined && input.references[referenced] ? [[field, input.references[referenced]]] : [];
    }),
  );
  const details = detailsOf(step, input.today);
  return {
    requestIdentifier: input.requestIdentifier,
    scenarioRunId: input.scenarioRunId,
    stepIndex: input.stepIndex,
    eventType: step.event,
    ...(action ? { action } : {}),
    simulatedTime: input.simulatedTime,
    people: peopleOf(step, input.context),
    items: itemsOf(step, input.context),
    ...(Object.keys(references).length > 0 ? { references } : {}),
    ...(Object.keys(details).length > 0 ? { details } : {}),
  };
}

export interface Delivery {
  outcome: EventOutcome;
  reason?: string;
}

/** 202 played; 501 the target has no intake; 422 the target declined; anything else, or no answer, is an error. */
export function outcomeOfReply(reply: EventReply): Delivery {
  if (reply === "timeout") return { outcome: "target-error", reason: "timeout" };
  if (reply.status === 202) return { outcome: "played" };
  if (reply.status === 501) return { outcome: "target-not-present" };
  if (reply.status === 422) {
    const reason = typeof reply.body.reason === "string" ? reply.body.reason : undefined;
    return { outcome: "target-refused", ...(reason ? { reason } : {}) };
  }
  return { outcome: "target-error", reason: `status-${reply.status}` };
}

export async function deliverEvent(
  client: MockControlClient, handle: MockRunHandle, event: EngineEvent, timeoutMs: number,
): Promise<Delivery> {
  return outcomeOfReply(await client.postEvent(handle, event, timeoutMs));
}
