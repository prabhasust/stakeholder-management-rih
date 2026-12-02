// The government side of each exchange (FR-019 to FR-022): invented officials in gov-sim.example send, reply, invite,
// respond, host, publish, change the directory and lodge, through the engine. No separate government service is built.
// The non-government-sender rule is owned by scenario-validator.ts; this module calls it and never repeats it.
import { assertGovernmentSender, governmentActor, type ScenarioContext } from "./scenario-validator";
import type { ScenarioStep } from "./types";

export interface GovernmentFacts {
  /** The official who acts, when the event is a government-side one. */
  actor?: { field: string; personId: string; address: string };
  /** The request identifier of the step a reply joins (FR-019). */
  thread?: string;
  /** The request identifier of the meeting an accept, decline, reschedule or end names. */
  meeting?: string;
  request?: string;
  /** Who hosts a Teams meeting (FR-020). */
  hostSide?: "client" | "government";
}

export function isGovernmentEvent(step: ScenarioStep): boolean {
  return governmentActor(step) !== undefined;
}

/**
 * Checks a government event is played by an official and gathers what the target needs to place it: the thread or
 * meeting it refers to and, for Teams, which side hosts. `references` maps an earlier step's id to its request identifier.
 */
export function playAsGovernment(
  step: ScenarioStep, stepIndex: number, context: ScenarioContext, references: Record<string, string>,
): GovernmentFacts {
  const facts: GovernmentFacts = {};
  const actor = governmentActor(step);
  if (actor) {
    assertGovernmentSender(step, stepIndex, context);
    const person = actor.address === undefined ? undefined : context.peopleByAddress.get(actor.address);
    if (person && actor.address) facts.actor = { field: actor.field, personId: person.personId, address: actor.address };
  }
  if (step.thread !== undefined) facts.thread = references[step.thread];
  if (step.meeting !== undefined) facts.meeting = references[step.meeting];
  if (step.request !== undefined) facts.request = references[step.request];
  if (step.host_side !== undefined) facts.hostSide = step.host_side;
  return facts;
}
