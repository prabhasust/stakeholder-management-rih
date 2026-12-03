// Adapter for AccessDecisionSource (F-006 FR-025, FR-011, R-15): the background service's job actions are decided by
// `packages/access-model` from the same settings read as the backend-for-frontend (R-02), so both give one answer for
// one question (T-ONE-01). A refusal is written to the access log by the service identity with
// `door=background-service` and sent as access.denied (FR-035, DEC-F006-09), when a refusal log is given.
import { randomUUID } from "node:crypto";
import { accessOf, decideAction, refusal, type Decision, type RecordFacts } from "../../../../packages/access-model";
import { createAccessSettingsReader, type SettingsListStore } from "../../../bff/src/access/access-settings-reader";
import { logRefusal, type RefusalLogDependencies } from "../../../bff/src/access/refusal-log";
import type { AccessDecisionSource } from "../domain/ports/access-decision-source";

/**
 * What a job action is, for the decision: a change to the hub's configuration (A-09). It is hub-wide and general,
 * so the only question left is the role's right; no record's scope or level is involved.
 */
const JOB_ACTION_TARGET: RecordFacts = {
  table: "srih_settings", kindClass: "configuration", scope: "hub-wide", sensitivity: "general", hasParent: false, isLink: false,
};

export interface AccessDecisionSourceDependencies {
  /** The settings rows, read for each decision (never cached): an administrator's change applies to the next one. */
  settingsStore: SettingsListStore;
  /** The access log and event sender. Absent, a refusal is still a refusal; it is audited by F-012's own log only. */
  refusalLog?: RefusalLogDependencies;
}

export function createAccessDecisionSource(dependencies: AccessDecisionSourceDependencies): AccessDecisionSource {
  const reader = createAccessSettingsReader();
  return {
    async mayTakeJobAction(callerTokenGroups, callerId) {
      const read = await reader.read(dependencies.settingsStore);
      // Settings that cannot be read give no role: the action is refused (fail closed, AM-10).
      const decision: Decision = read.kind === "store-unavailable"
        ? refusal("settings_unusable")
        : decideAction(accessOf(callerTokenGroups, read, callerId), "edit", JOB_ACTION_TARGET);
      if (!decision.allowed && dependencies.refusalLog) {
        await logRefusal(dependencies.refusalLog, {
          objectId: callerId, requestId: randomUUID(), action: "job-action", receipt: decision.receipt, door: "background-service",
        });
      }
      return decision;
    },
  };
}
