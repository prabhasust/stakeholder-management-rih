// The feeds mock's scenario engine intake (feeds-mock.md "Scenario engine intake"; FR-021, F-043 Q2).
// The engine posts `directory.change` and `policy.publish` events to a mock run it made itself, so what a step plays lands
// in that run only. Two rules keep the intake from guessing:
//   - a cast person is accepted only through the explicit table below (a new row needs a change to the specification);
//   - the kind of an item is read from the run's seed by its id, never from the id the caller sends.
// A step that does not fit is refused with a short reason and nothing is added (nothing is half-applied).
import type { EngineEvent } from "../shared/engine-event";
import type { EngineIntakeRegistry, IntakeContext, IntakeHandler, IntakeReply } from "../shared/engine-intake-registry";
import type { MockRunManager } from "../shared/run-manager";
import type { FeedsState } from "./state";

const SYSTEM_ID = "SYS-013";
const ACCEPTED: IntakeReply = { outcome: "accepted" };

/** The simulation cast officials the intake accepts, each with the directory entry of seed `sys-013` that is theirs. */
const MAPPED_OFFICIALS = [
  { personId: "PERSON-004", workEmail: "official.004@gov-sim.example" },
];

const refuse = (reason: string): IntakeReply => ({ outcome: "refused", reason });

/** The step's action (`role-change`) in the form the seed gives a change kind (`role_change`). */
const changeKindOf = (action: string | undefined): string => (action ?? "").replaceAll("-", "_");

/** The one official of the table the step names as its `person`, if any. */
function mappedOfficialOf(event: EngineEvent): { personId: string; workEmail: string } | undefined {
  return MAPPED_OFFICIALS.find((official) => event.people.some(
    (person) => person.role === "person" && person.personId === official.personId && person.address === official.workEmail,
  ));
}

function playDirectoryChange(state: FeedsState, event: EngineEvent): IntakeReply {
  const official = mappedOfficialOf(event);
  if (!official) return refuse("person-not-mapped");
  const at = new Date(event.simulatedTime);

  const [item] = event.items;
  if (!item) {
    // Only a departure may name no item: it copies the person's latest entry (feeds-mock.md).
    if (event.action !== "departure") return refuse("item-missing");
    return state.playDepartureWithoutItem(official.workEmail, at) ? ACCEPTED : refuse("no-entry-to-copy");
  }

  const record = state.seedRecords.find((candidate) => candidate.itemId === item.itemId);
  if (!record) return refuse("item-not-in-seed");
  if (!record.itemId.startsWith("PACK-ITEM-71")) return refuse("item-is-not-a-directory-change");
  // "When the step's person and the item's person differ, the step is refused; no rule picks one."
  if (record.realInterfaceForm.workEmail !== official.workEmail) return refuse("person-mismatch");
  if (record.realInterfaceForm.changeKind !== changeKindOf(event.action)) return refuse("change-kind-mismatch");
  if (!state.heldForEngine.includes(record)) return refuse("item-already-served");

  state.playDirectoryChange(record, at);
  return ACCEPTED;
}

function playPolicyPublish(state: FeedsState, event: EngineEvent): IntakeReply {
  const [item] = event.items;
  if (!item) return refuse("item-missing");
  const record = state.seedRecords.find((candidate) => candidate.itemId === item.itemId);
  if (!record) return refuse("item-not-in-seed");
  if (!record.itemId.startsWith("PACK-ITEM-72") && !record.itemId.startsWith("PACK-ITEM-73")) return refuse("item-is-not-policy-or-consultation");

  const closesAt = typeof event.details?.closes_at === "string" ? new Date(event.details.closes_at) : undefined;
  if (closesAt && Number.isNaN(closesAt.getTime())) return refuse("closes-at-invalid");

  const outcome = state.playPolicyPublish(record, new Date(event.simulatedTime), closesAt);
  return outcome === "already-published" ? refuse("item-already-published") : ACCEPTED;
}

/** The handler for both event types, given how to find the feeds state of a run. A run with no state is a mock that is not running. */
export function createFeedsEngineIntake(stateOf: (runId: string) => FeedsState | undefined): IntakeHandler {
  return (event: EngineEvent, context: IntakeContext): IntakeReply => {
    const state = stateOf(context.runId);
    // The registry turns this into a 500 `unavailable`, which the engine reports as target-error.
    if (!state) throw new Error("The run has no feeds state: the feeds mock is not running");

    const reply = event.eventType === "directory.change" ? playDirectoryChange(state, event) : playPolicyPublish(state, event);
    // Names only, as every entry of the log (PF-09): which event came, not what it held.
    state.log.record({
      requestIdentifier: event.requestIdentifier, method: "POST", path: `intake:${event.eventType}`,
      parameterNames: [], headerNames: [], bodyFieldNames: Object.keys(event),
      persona: context.personaId ?? "none", status: reply.outcome === "accepted" ? 202 : 422, origin: "scenario_engine",
    });
    return reply;
  };
}

/** Registers the intake for `SYS-013` on the environment's registry; the state comes from the run manager the mock is built on. */
export function registerFeedsEngineIntake(registry: EngineIntakeRegistry, manager: MockRunManager): void {
  const handler = createFeedsEngineIntake((runId) => manager.getBackendState<FeedsState>(runId));
  registry.register(SYSTEM_ID, "directory.change", handler);
  registry.register(SYSTEM_ID, "policy.publish", handler);
}
