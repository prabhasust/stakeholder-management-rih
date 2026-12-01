// The scenario validator (FR-003, FR-007, FR-022, FR-035, NFR-007): shape and meaning checks, run before anything
// plays. A refusal names the first failing step and field and never repeats an address, a name or any content.
import { readFileSync } from "node:fs";
import type { SimulationCastFile, SimulationPerson } from "../../data/synthetic/simulation-cast";
import { validateAgainstContract } from "../shared/contract-loader";
import { catalogueSystemIds } from "./catalogue";
import { EVENT_CATALOGUE, actionDefinition, isEventType, isKnownAction } from "./event-catalogue";
import { ScenarioTimeError, stepTimeOrdinal } from "./scenario-time";
import {
  ScenarioRefusal, type Expectation, type RefusalRule, type Scenario, type ScenarioStep,
} from "./types";

const SCENARIO_SCHEMA = "specs/043-scenario-engine-and-simulation/contracts/scenario.schema.json";
const SIMULATION_DOMAINS = ["evo-sim.example", "gov-sim.example"];
const TIMING_MODES = ["live", "fast", "step"];
const EXPECTATION_KINDS = ["target_received", "event_outcome", "probe_result", "direct_call_reply", "capture_item_for", "no_capture_item_for", "siem_event"];
const EXPECTATION_OPTIONS = ["within_minutes", "after_step"];
const MOCK_FAULTS = ["down", "slow", "throttled", "bad_data", "duplicate"];
const PROXY_FAULTS = ["error", "throttled", "slow"];
/** Fields that name one person or a list of people, by address. */
const PERSON_FIELDS = ["from", "organiser", "user", "person", "responder", "approver", "to", "attendees"] as const;
const TIME_FIELDS = ["at", "new_at", "closes_at"];

export interface ContextItem {
  itemId: string;
  scope: string;
  sensitivity: "general" | "sensitive" | "restricted";
  dataClass: string;
  realInterfaceForm: Record<string, unknown>;
}

/** What a scenario's names are checked against: the cast, the pack's items and the integration catalogue. */
export interface ScenarioContext {
  peopleByAddress: Map<string, SimulationPerson>;
  items: Map<string, ContextItem>;
  systemIds: Set<string>;
}

let cachedContext: ScenarioContext | undefined;

export function loadScenarioContext(): ScenarioContext {
  if (cachedContext) return cachedContext;
  const cast = JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as SimulationCastFile;
  const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { items: ContextItem[] };
  cachedContext = {
    peopleByAddress: new Map(cast.people.map((person) => [person.address, person])),
    items: new Map([...pack.items, ...cast.items].map((item) => [item.itemId, item as ContextItem])),
    systemIds: catalogueSystemIds(),
  };
  return cachedContext;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function refusal(rule: RefusalRule, stepIndex: number | undefined, field: string | undefined, detail: string): ScenarioRefusal {
  return new ScenarioRefusal(rule, stepIndex, field, detail);
}

function stringsIn(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** A step may not name where an event goes (FR-003): no address, no port, no mock-control path. */
function assertNamesNoTarget(step: Record<string, unknown>, index: number): void {
  for (const [field, value] of Object.entries(step)) {
    if (TIME_FIELDS.includes(field)) continue;
    for (const text of stringsIn(value)) {
      if (/\/v1\/|mock-runs/i.test(text)) throw refusal("control-operation-named", index, field, "A step may not name a mock-control operation.");
      if (/:\/\/|localhost|\b\d{1,3}(\.\d{1,3}){3}\b|\[::1\]|[a-z0-9.-]+:\d{4,5}\b/i.test(text)) {
        throw refusal("mock-address-named", index, field, "A step may not name a mock or a service address.");
      }
    }
  }
}

function assertSimulationDomains(addresses: Record<string, unknown>, index: number | undefined, fields: readonly string[]): void {
  for (const field of fields) {
    for (const address of stringsIn(addresses[field])) {
      const domain = address.split("@")[1];
      if (domain !== undefined && !SIMULATION_DOMAINS.includes(domain)) {
        throw refusal("address-outside-simulation-domains", index, field, "Only addresses in the two simulation domains are allowed.");
      }
    }
  }
}

function assertKnownPeople(step: Record<string, unknown>, index: number, context: ScenarioContext): void {
  for (const field of PERSON_FIELDS) {
    for (const address of stringsIn(step[field])) {
      if (!context.peopleByAddress.has(address)) throw refusal("unknown-person", index, field, "The person is not in the simulation cast.");
    }
  }
}

/** The person who acts in a government-side event, or undefined when the event is not government-side (FR-022). */
export function governmentActor(step: ScenarioStep): { field: string; address: string | undefined } | undefined {
  const rule = EVENT_CATALOGUE[step.event].sideRule;
  if (!rule || (rule.appliesTo && !rule.appliesTo(step))) return undefined;
  return { field: rule.actorField, address: step[rule.actorField] };
}

/** The one place the non-government-sender rule lives; government-side.ts calls it and does not repeat it. */
export function assertGovernmentSender(step: ScenarioStep, index: number, context: ScenarioContext): void {
  const actor = governmentActor(step);
  const person = actor?.address === undefined ? undefined : context.peopleByAddress.get(actor.address);
  if (actor && person && person.side !== "government") {
    throw refusal("non-government-sender", index, actor.field, "This event is played by the government side, so its sender must be a government official.");
  }
}

function assertKnownItems(step: ScenarioStep, index: number, context: ScenarioContext): void {
  for (const [field, ids] of [["item", step.item === undefined ? [] : [step.item]], ["attachments", step.attachments ?? []]] as const) {
    for (const itemId of ids) {
      if (!context.items.has(itemId)) throw refusal("unknown-item", index, field, "The item is not in the synthetic pack.");
    }
  }
  const title = step.item === undefined ? undefined : context.items.get(step.item)?.realInterfaceForm.title;
  if (step.subject !== undefined && step.subject !== title) {
    throw refusal("schema-violation", index, "subject", "The subject, when given, must equal the item's title.");
  }
}

function assertSystemAndFault(step: ScenarioStep, index: number, context: ScenarioContext): void {
  if (step.system === undefined) return;
  if (step.system !== "direct-call-proxy" && !context.systemIds.has(step.system)) {
    throw refusal("unknown-system", index, "system", "The system is not in the integration catalogue.");
  }
  if (step.fault === undefined) return;
  const allowed = step.system === "direct-call-proxy" ? PROXY_FAULTS : MOCK_FAULTS;
  if (!allowed.includes(step.fault)) {
    // The proxy offers three faults; naming another asks it for an action it does not have (tasks feedback 1, reading 4).
    throw refusal("unknown-action", index, "fault", "This system does not offer that fault.");
  }
}

const REFERENCES: Array<{ field: "thread" | "meeting" | "request"; event: string }> = [
  { field: "thread", event: "mail.send" }, { field: "meeting", event: "calendar.invite" }, { field: "request", event: "pam.request" },
];

function assertReferences(step: ScenarioStep, index: number, earlier: Map<string, ScenarioStep>): void {
  for (const { field, event } of REFERENCES) {
    const referenced = step[field];
    if (referenced !== undefined && earlier.get(referenced)?.event !== event) {
      throw refusal("invalid-reference", index, field, "The reference does not name an earlier step of the right kind.");
    }
  }
}

function assertTimes(step: ScenarioStep, index: number): void {
  try {
    if (step.closes_at !== undefined && stepTimeOrdinal(step.closes_at) <= stepTimeOrdinal(step.at)) {
      throw refusal("invalid-time", index, "closes_at", "The closing time must be later than the step's own time.");
    }
  } catch (error) {
    if (error instanceof ScenarioTimeError) throw refusal("invalid-time", index, "closes_at", error.message);
    throw error;
  }
}

/** Maps the first schema error of one step to its field, so the refusal can name it. */
function assertStepShape(step: Record<string, unknown>, index: number): void {
  const [first] = validateAgainstContract(SCENARIO_SCHEMA, "#/$defs/ScenarioStep", step);
  if (!first) return;
  const field = /^\$\.([a-z_]+)/.exec(first)?.[1];
  throw refusal("schema-violation", index, field, "The value is not in the form the schema allows.");
}

function assertFieldsFitEvent(step: Record<string, unknown>, index: number): void {
  const definition = actionDefinition(step.event as ScenarioStep["event"], step.action as string | undefined);
  if (!definition) throw refusal("unknown-action", index, "action", "The event does not accept that action.");
  const allowed = new Set(["id", "at", "event", "action", ...definition.required, ...definition.optional]);
  for (const field of Object.keys(step)) {
    if (!allowed.has(field)) throw refusal("schema-violation", index, field, "This event and action do not use this field.");
  }
  for (const field of definition.required) {
    if (step[field] === undefined) throw refusal("schema-violation", index, field, "This field is required by the event and action.");
  }
}

function validateStep(raw: unknown, index: number, earlier: Map<string, ScenarioStep>, context: ScenarioContext): ScenarioStep {
  if (!isObject(raw)) throw refusal("schema-violation", index, undefined, "The step is not a mapping.");
  assertNamesNoTarget(raw, index);
  assertSimulationDomains(raw, index, PERSON_FIELDS);
  if (typeof raw.event !== "string" || !isEventType(raw.event)) throw refusal("unknown-event-type", index, "event", "The event type is not one of the twelve.");
  if (raw.action !== undefined && (typeof raw.action !== "string" || !isKnownAction(raw.event, raw.action))) {
    throw refusal("unknown-action", index, "action", "The event does not accept that action.");
  }
  if (raw.action === undefined && !isKnownAction(raw.event, undefined)) throw refusal("unknown-action", index, "action", "The event needs an action.");
  assertFieldsFitEvent(raw, index);
  assertStepShape(raw, index);
  const step = raw as unknown as ScenarioStep;
  if (step.id !== undefined && earlier.has(step.id)) throw refusal("schema-violation", index, "id", "Two steps have the same id.");
  assertKnownPeople(raw, index, context);
  assertGovernmentSender(step, index, context);
  assertKnownItems(step, index, context);
  assertSystemAndFault(step, index, context);
  assertReferences(step, index, earlier);
  assertTimes(step, index);
  return step;
}

function validateExpectation(raw: unknown, position: number, stepIds: Set<string>, context: ScenarioContext): void {
  const label = `Expectation ${position}`;
  if (!isObject(raw)) throw refusal("schema-violation", undefined, "expect", `${label} is not a mapping.`);
  const kinds = Object.keys(raw).filter((key) => !EXPECTATION_OPTIONS.includes(key));
  if (kinds.length !== 1) throw refusal("schema-violation", undefined, "expect", `${label} must have exactly one kind.`);
  if (!EXPECTATION_KINDS.includes(kinds[0])) throw refusal("unknown-expectation-kind", undefined, "expect", `${label} has a kind that is not one of the seven.`);
  assertSimulationDomains(raw, undefined, ["capture_item_for", "no_capture_item_for"]);
  // A breach is never expected: the probe's detection is proved in the probe's own tests, not in a scenario.
  if (raw.probe_result === "fail") throw refusal("schema-violation", undefined, "expect", `${label} expects a probe fail, which a scenario may not do.`);
  if (validateAgainstContract(SCENARIO_SCHEMA, "#/$defs/Expectation", raw).length > 0) {
    throw refusal("schema-violation", undefined, "expect", `${label} is not in the form the schema allows.`);
  }
  const referenced = [raw.after_step, ...["target_received", "event_outcome", "direct_call_reply"].map((kind) => (raw[kind] as { step?: string } | undefined)?.step)];
  if (referenced.some((id) => typeof id === "string" && !stepIds.has(id))) {
    throw refusal("invalid-reference", undefined, "expect", `${label} names a step that is not in the file.`);
  }
  for (const kind of ["capture_item_for", "no_capture_item_for"]) {
    if (typeof raw[kind] === "string" && !context.peopleByAddress.has(raw[kind] as string)) {
      throw refusal("unknown-person", undefined, "expect", `${label} names a person who is not in the simulation cast.`);
    }
  }
}

function assertTopLevelShape(root: Record<string, unknown>): void {
  const { scenario, mode, steps, trace, expect: expectations } = root;
  if (Object.keys(root).some((key) => !["scenario", "mode", "steps", "expect", "trace"].includes(key))) {
    throw refusal("schema-violation", undefined, undefined, "The file holds a key that scenario files do not use.");
  }
  if (typeof scenario !== "string" || scenario.length < 1 || scenario.length > 200) throw refusal("schema-violation", undefined, "scenario", "Field scenario must be a title of 1 to 200 characters.");
  if (typeof mode !== "string" || !TIMING_MODES.includes(mode)) throw refusal("schema-violation", undefined, "mode", "Field mode must be live, fast or step.");
  if (!Array.isArray(steps) || steps.length < 1 || steps.length > 500) throw refusal("schema-violation", undefined, "steps", "A scenario needs 1 to 500 steps.");
  if (expectations !== undefined && (!Array.isArray(expectations) || expectations.length > 200)) throw refusal("schema-violation", undefined, "expect", "A scenario may have at most 200 expectations.");
  if (validateAgainstContract(SCENARIO_SCHEMA, "#/properties/trace", trace).length > 0) throw refusal("schema-violation", undefined, "trace", "Field trace must list 1 to 50 requirement ids.");
}

/** Throws a ScenarioRefusal naming the first problem; returns the scenario typed when there is none. */
export function validateScenario(raw: unknown, context: ScenarioContext = loadScenarioContext()): Scenario {
  if (!isObject(raw)) throw refusal("schema-violation", undefined, undefined, "The scenario file is not a mapping of keys to values.");
  assertTopLevelShape(raw);
  const earlier = new Map<string, ScenarioStep>();
  const steps = (raw.steps as unknown[]).map((entry, position) => {
    const step = validateStep(entry, position + 1, earlier, context);
    if (step.id !== undefined) earlier.set(step.id, step);
    return step;
  });
  const stepIds = new Set(earlier.keys());
  ((raw.expect ?? []) as Expectation[]).forEach((expectation, position) => validateExpectation(expectation, position + 1, stepIds, context));
  return { scenario: raw.scenario as string, mode: raw.mode as Scenario["mode"], steps, expect: raw.expect as Expectation[] | undefined, trace: raw.trace as string[] };
}
