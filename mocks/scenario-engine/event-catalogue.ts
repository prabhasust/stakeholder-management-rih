// The 12 event types, the actions each accepts and the fields each action needs (FR-001, FR-011, FR-035, SIM 7.2).
// tests/unit/event-catalogue.test.ts keeps this table equal to the "x-fields-by-event" table of scenario.schema.json.
import { EVENT_TYPES, type EventType } from "../shared/engine-event";
import type { ScenarioStep, TargetProfile } from "./types";

export interface ActionDefinition {
  required: readonly string[];
  optional: readonly string[];
}

/** Who must act in a government-side event (FR-022): the person in `actorField` must be a government official. */
export interface SideRule {
  actorField: "from" | "organiser" | "person";
  appliesTo?: (step: ScenarioStep) => boolean;
}

export interface EventDefinition {
  eventType: EventType;
  sideRule?: SideRule;
  /** The action taken when a step names none; absent when the step must name one. */
  defaultAction?: string;
  /** Keyed by action name; an event with no actions has one entry keyed "". */
  actions: Record<string, ActionDefinition>;
  /** The one-sentence obligation each target's intake must meet (FR-011). */
  asksOfTarget: string;
}

const none: ActionDefinition = { required: [], optional: [] };

export const EVENT_CATALOGUE: Record<EventType, EventDefinition> = {
  "mail.send": {
    eventType: "mail.send",
    sideRule: { actorField: "from" },
    defaultAction: "send",
    actions: {
      send: { required: ["from", "to", "item"], optional: ["attachments", "subject"] },
      reply: { required: ["from", "to", "item", "thread"], optional: ["attachments", "subject"] },
    },
    asksOfTarget: "Put the item, with attachments, in each recipient's mailbox as from the sender; a reply joins the thread of the referenced step.",
  },
  "calendar.invite": {
    eventType: "calendar.invite",
    sideRule: { actorField: "organiser", appliesTo: (step) => (step.action ?? "invite") === "invite" },
    defaultAction: "invite",
    actions: {
      invite: { required: ["organiser", "attendees", "item"], optional: ["subject"] },
      accept: { required: ["responder", "meeting"], optional: [] },
      decline: { required: ["responder", "meeting"], optional: [] },
      reschedule: { required: ["organiser", "meeting", "new_at"], optional: [] },
    },
    asksOfTarget: "Create the meeting in each attendee's calendar; record accept, decline or a new time for the referenced meeting.",
  },
  "calendar.end": {
    eventType: "calendar.end",
    actions: { "": { required: ["meeting"], optional: [] } },
    asksOfTarget: "Mark the referenced meeting ended at the simulated time.",
  },
  "teams.meeting": {
    eventType: "teams.meeting",
    sideRule: { actorField: "organiser", appliesTo: (step) => step.host_side === "government" },
    actions: { "": { required: ["organiser", "attendees", "item", "host_side"], optional: [] } },
    asksOfTarget: "Hold a meeting with the transcript item, recorded as hosted by host_side.",
  },
  "user.action": {
    eventType: "user.action",
    actions: {
      "lodge-submission": { required: ["user", "item"], optional: [] },
      "direct-call": { required: ["user", "service"], optional: [] },
      "test-action": { required: ["user"], optional: ["item"] },
      // F-018 CR-F018-06 (additive): the two capture actions, performed against the hub's backend.
      "save-to-hub": { required: ["user", "item"], optional: [] },
      "capture-session-tick": { required: ["user"], optional: [] },
      // F-022 CR-F022-07 (additive): the position approval steps, performed against the hub's backend. `service` names the position.
      "submit-position-version": { required: ["user", "service"], optional: [] },
      "return-position-version": { required: ["user", "service", "reason"], optional: [] },
      "approve-position-version": { required: ["user", "service"], optional: [] },
    },
    asksOfTarget: "Perform the action as the named user with that user's credential.",
  },
  "directory.change": {
    eventType: "directory.change",
    sideRule: { actorField: "person" },
    actions: {
      "role-change": { required: ["person", "item"], optional: [] },
      move: { required: ["person", "item"], optional: [] },
      departure: { required: ["person"], optional: ["item"] },
    },
    asksOfTarget: "Show the role change, move or departure from the simulated time.",
  },
  "policy.publish": {
    eventType: "policy.publish",
    actions: { "": { required: ["item"], optional: ["closes_at"] } },
    asksOfTarget: "Show the policy item or consultation, with its closing date, from the simulated time.",
  },
  "identity.change": {
    eventType: "identity.change",
    actions: {
      joiner: { required: ["user"], optional: [] },
      mover: { required: ["user", "scope"], optional: [] },
      leaver: { required: ["user"], optional: [] },
      // F-009 CR-F009-05 (additive): play the one change record the pack planned, named by its change id.
      planned: { required: ["user", "change"], optional: [] },
    },
    asksOfTarget: "Apply the joiner, mover or leaver change to the user, or the planned change record the step names.",
  },
  "pam.request": {
    eventType: "pam.request",
    defaultAction: "request",
    actions: {
      request: { required: ["user", "reason", "minutes"], optional: [] },
      approve: { required: ["approver", "request"], optional: [] },
      refuse: { required: ["approver", "request"], optional: [] },
    },
    asksOfTarget: "Hold the request with reason and minutes; record approve or refuse as the approver.",
  },
  "probe.attempt": {
    eventType: "probe.attempt",
    actions: { "": none },
    asksOfTarget: "Run the retail-side probe; return its result and probe report identifier.",
  },
  "fault.set": {
    eventType: "fault.set",
    defaultAction: "set",
    actions: {
      set: { required: ["system", "fault"], optional: [] },
      clear: { required: ["system"], optional: [] },
    },
    asksOfTarget: "Set or clear the fault on the named system's mock run, or on the direct-call proxy.",
  },
  tick: {
    eventType: "tick",
    actions: { "": { required: ["job"], optional: [] } },
    asksOfTarget: "Run the named scheduled job now.",
  },
};

export function isEventType(value: unknown): value is EventType {
  return typeof value === "string" && (EVENT_TYPES as readonly string[]).includes(value);
}

/** True when `action` is one the event accepts; with no action, true only if the event has a default or needs none. */
export function isKnownAction(eventType: string, action: string | undefined): boolean {
  if (!isEventType(eventType)) return false;
  const definition = EVENT_CATALOGUE[eventType];
  if (action === undefined) return definition.defaultAction !== undefined || "" in definition.actions;
  return action !== "" && Object.hasOwn(definition.actions, action);
}

/** The action a step takes: the one it names, else the event's default, else "" for an event with no actions. */
export function resolveAction(eventType: EventType, action: string | undefined): string {
  return action ?? EVENT_CATALOGUE[eventType].defaultAction ?? "";
}

export function actionDefinition(eventType: EventType, action: string | undefined): ActionDefinition | undefined {
  return EVENT_CATALOGUE[eventType].actions[resolveAction(eventType, action)];
}

/** Where a user action goes in each profile (data-model "EventDefinition"). */
const USER_ACTION_TARGETS: Record<string, Record<TargetProfile, string>> = {
  "lodge-submission": { local: "SYS-023", "test-only-target": "test-only-target" },
  "direct-call": { local: "direct-call-proxy", "test-only-target": "direct-call-proxy" },
  "test-action": { local: "test-only-target", "test-only-target": "test-only-target" },
  // F-018: these call the hub's backend, which is no mock system, and the run report allows no other name for that.
  "save-to-hub": { local: "none", "test-only-target": "none" },
  "capture-session-tick": { local: "none", "test-only-target": "none" },
  // F-022: also the hub's backend.
  "submit-position-version": { local: "none", "test-only-target": "none" },
  "return-position-version": { local: "none", "test-only-target": "none" },
  "approve-position-version": { local: "none", "test-only-target": "none" },
};

/** The system a step goes to, as the run log names it. `fields.system` is the named system of a fault.set. */
export function targetFor(
  eventType: EventType,
  action: string | undefined,
  profile: TargetProfile,
  fields: { system?: string } = {},
): string {
  const toTestOnly = (local: string) => (profile === "local" ? local : "test-only-target");
  switch (eventType) {
    case "mail.send": return toTestOnly("SYS-002");
    case "calendar.invite":
    case "calendar.end": return toTestOnly("SYS-021");
    case "teams.meeting": return toTestOnly("SYS-003");
    case "directory.change":
    case "policy.publish": return toTestOnly("SYS-013");
    case "identity.change": return toTestOnly("SYS-001");
    case "pam.request": return toTestOnly("SYS-012");
    case "tick": return toTestOnly("SYS-007");
    case "probe.attempt": return "ring-fence-probe";
    case "fault.set": return fields.system ?? "none";
    case "user.action": return USER_ACTION_TARGETS[action ?? ""]?.[profile] ?? "none";
  }
}
