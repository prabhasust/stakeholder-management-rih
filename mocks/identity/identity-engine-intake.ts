// The identity mock's engine intake for SYS-001 `identity.change` (T014; FR-017, SIM-RT-01, SIM-RT-06;
// contracts/identity-mock-directory-changes.openapi.yaml `x-engine-intake`). A scenario says "this user joins, moves or
// leaves"; the intake plays only what the pack planned for that user (`sys-001-changes.json`):
//   1. find the user by the address the engine sends;
//   2. find exactly one planned record for that user whose engine action is the step's action (a mover's scope too),
//      or, for the action `planned` (CR-F009-05), the one record the step names by its change id;
//   3. apply the record's steps through the same `applyDirectoryChange` the control route uses.
// Anything else is refused with a short reason the run report shows, and changes nothing, so a scenario can never
// make up a directory change (threat T-17). The reply shape is F-043's, unchanged (ADR-005).
import type { ChangeRecord, ChangeRecordsFile } from "../../data/synthetic/directory/generate-directory-changes";
import type { EngineEvent } from "../shared/engine-event";
import type { EngineIntakeRegistry, IntakeReply } from "../shared/engine-intake-registry";
import { loadChangeRecords, type ChangeRecordsChecks } from "./change-records";
import type { IdentityRunState } from "./identity-run-state";

export const IDENTITY_SYSTEM_ID = "SYS-001";

export interface IdentityIntakeOptions {
  /** The run's identity state, as the HTTP routes see it. */
  stateFor: (runId: string) => IdentityRunState;
  /** Where the planned changes are. Absent: the pack's own file, which needs a person's review. */
  changeRecordsPath?: string;
  changeRecordsChecks?: ChangeRecordsChecks;
}

const refused = (reason: string): IntakeReply => ({ outcome: "refused", reason });

/**
 * The one planned record this step may play, or undefined. Two matches are refused too: the pack must say which
 * change is meant, so the intake never guesses.
 */
export function plannedRecordFor(file: ChangeRecordsFile, userId: string, event: EngineEvent): ChangeRecord | undefined {
  // CR-F009-05: `planned` names the record by its change id; it must still be this user's and played at run time.
  if (event.action === "planned") {
    const named = file.changes.find((record) => record.changeId === event.details?.change);
    return named?.playedAtRunTime && named.directoryObjectId === userId ? named : undefined;
  }
  const matches = file.changes.filter((record) =>
    record.playedAtRunTime
    && record.directoryObjectId === userId
    && record.engineAction === event.action
    && (event.action !== "mover" || record.targetScope === event.details?.scope));
  return matches.length === 1 ? matches[0] : undefined;
}

/** Registers the intake on the run manager's registry, for every run. */
export function registerIdentityIntake(registry: EngineIntakeRegistry, options: IdentityIntakeOptions): void {
  registry.register(IDENTITY_SYSTEM_ID, "identity.change", (event, context) => {
    // Read on each step, so a review recorded during a session counts at once, and a refused file only refuses steps:
    // it never stops the mock from starting.
    let file: ChangeRecordsFile;
    try {
      file = loadChangeRecords(options.changeRecordsPath, options.changeRecordsChecks);
    } catch {
      return refused("change-records-refused");
    }
    const state = options.stateFor(context.runId);
    const address = event.people.find((person) => person.role === "user")?.address;
    const user = address === undefined ? undefined : state.findUserByPrincipalName(address);
    const record = user === undefined ? undefined : plannedRecordFor(file, user.id, event);
    // FR-019 item 1: the history is already in the identity seed, so it is never played again; the reason says so.
    const named = event.action === "planned" ? file.changes.find((candidate) => candidate.changeId === event.details?.change) : undefined;
    if (!record && named !== undefined && !named.playedAtRunTime && named.directoryObjectId === user?.id) {
      state.record({ requestIdentifier: event.requestIdentifier, operationId: "identity.change", outcome: "history_not_replayed" });
      return refused("history-not-replayed");
    }
    if (!record) {
      state.record({ requestIdentifier: event.requestIdentifier, operationId: "identity.change", outcome: "no_planned_change" });
      return refused("no-planned-change");
    }
    // Every step is checked before the first is applied, so a refusal never leaves half a change behind. The generator
    // made the steps from the seed, so this fails only if the seed and the records were made from different packs.
    const stepsFit = record.steps.every((step) =>
      state.findUserById(step.directoryObjectId) !== undefined
      && (step.groupId === undefined || state.groups.some((group) => group.id === step.groupId)));
    if (!stepsFit) return refused("no-planned-change");
    for (const step of record.steps) {
      const outcome = state.applyDirectoryChange(step);
      if (outcome.kind !== "ok") return refused("no-planned-change");
      state.record({
        requestIdentifier: event.requestIdentifier,
        operationId: "applyDirectoryChange",
        outcome: outcome.value.applied ? "applied" : "already_in_effect",
      });
    }
    // The change id, never the person: the log is read by people who need not know who left (privacy threat P-01).
    state.record({ requestIdentifier: event.requestIdentifier, operationId: "identity.change", outcome: `played:${record.changeId}` });
    return { outcome: "accepted" };
  });
}
