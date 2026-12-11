// The portal mock's scenario engine intake (portal-mock.md "Scenario engine intake"; FR-021, F-043 Q2).
// The engine posts `user.action` `lodge-submission` to a mock run it made for the acting cast person. The portal accepts
// the event only when:
//   - the person is in the explicit table below, which names the seeded hub user the lodging is made as;
//   - the run's persona is that person's own persona (so a test persona or the hub's own identity can never act as them);
//   - the item is a `submission` of the run's seed that the engine holds (the kind is read from the seed, not from the id).
// The lodging then follows rules PP-03 to PP-06 as a hand lodging does. A refused event adds nothing.
import type { EngineEvent } from "../shared/engine-event";
import type { EngineIntakeRegistry, IntakeContext, IntakeHandler, IntakeReply } from "../shared/engine-intake-registry";
import type { MockRunManager } from "../shared/run-manager";
import { MARKING } from "./routes";
import type { PortalState } from "./state";

const SYSTEM_ID = "SYS-023";
const ACCEPTED: IntakeReply = { outcome: "accepted" };

/**
 * The cast persons the intake accepts. `hubUserId` is the first seeded hub user, in the identity seed's order, whose only
 * scope is Network and whose clearance is General (checked in tests/helpers/public-sources-harness.ts, SEEDED_LODGER_ID).
 */
const MAPPED_LODGERS = [
  {
    personId: "PERSON-002", address: "sim.engager01@evo-sim.example", personaId: "MOCK-PERSON-002",
    hubUserId: "0e5a1000-0000-5000-8000-716cdfc6d2b0",
  },
];

const refuse = (reason: string): IntakeReply => ({ outcome: "refused", reason });

function lodge(state: PortalState, event: EngineEvent, context: IntakeContext): IntakeReply {
  if (event.action !== "lodge-submission") return refuse("action-not-supported");
  const lodger = MAPPED_LODGERS.find((candidate) => event.people.some(
    (person) => person.role === "user" && person.personId === candidate.personId && person.address === candidate.address,
  ));
  if (!lodger) return refuse("person-not-mapped");
  if (context.personaId !== lodger.personaId) return refuse("persona-mismatch");

  const [item] = event.items;
  if (!item) return refuse("item-missing");
  const record = state.seedRecords.find((candidate) => candidate.itemId === item.itemId);
  if (!record) return refuse("item-not-in-seed");
  if (!record.itemId.startsWith("PACK-ITEM-74")) return refuse("item-is-not-a-submission");
  if (!state.heldForEngine.includes(record)) return refuse("item-already-served");
  // PP-08: the text of every lodging carries the simulated-data marking.
  if (!record.mockSeedForm.text.includes(MARKING)) return refuse("marking-missing");

  const outcome = state.lodgeHeldSubmission(record, {
    runId: context.runId, lodgerId: lodger.hubUserId, idempotencyKey: event.requestIdentifier, now: new Date(event.simulatedTime),
  });
  if (outcome.outcome === "already_played") return refuse("item-already-played");
  if (outcome.outcome === "unknown_consultation") return refuse("unknown-consultation");
  return ACCEPTED;
}

/**
 * The handler, given how to find the portal state of a run. A run with no state is a mock that is not running. The receipt
 * identifier is not written anywhere here: a test reads it from the mock in process (DEC-F037-16).
 */
export function createPortalEngineIntake(stateOf: (runId: string) => PortalState | undefined): IntakeHandler {
  return (event: EngineEvent, context: IntakeContext): IntakeReply => {
    const state = stateOf(context.runId);
    // The registry turns this into a 500 `unavailable`, which the engine reports as target-error.
    if (!state) throw new Error("The run has no portal state: the portal mock is not running");

    const reply = lodge(state, event, context);
    state.log.record({
      requestIdentifier: event.requestIdentifier, method: "POST", path: `intake:${event.eventType}`,
      parameterNames: [], headerNames: [], bodyFieldNames: Object.keys(event),
      persona: context.personaId ?? "none", status: reply.outcome === "accepted" ? 202 : 422, origin: "scenario_engine",
    });
    return reply;
  };
}

/** Registers the intake for `SYS-023` on the environment's registry; the state comes from the run manager the mock is built on. */
export function registerPortalEngineIntake(registry: EngineIntakeRegistry, manager: MockRunManager): void {
  registry.register(SYSTEM_ID, "user.action", createPortalEngineIntake((runId) => manager.getBackendState<PortalState>(runId)));
}
