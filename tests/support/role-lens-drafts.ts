// F-015 T031 and later: the pack's draft interactions of the role lens, found by the plan's key (test-only).
// The plan (data/synthetic/config/role-lens-plan.json) names each draft by `key` and `subject`; the pack's interaction row with
// that subject is the draft. Settings the suggestions depend on (the AI switch and the field modes) are changed through the
// hub administrator's own routes, as a person would.
import { readFileSync } from "node:fs";
import { rowIdOf } from "../../data/synthetic/hub-records";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

interface PlannedInteraction { key: string; subject: string; owner: string }
interface PackRow { mockSeedForm?: Record<string, unknown> }

/** The hub id of the pack's draft (or interaction) the role lens plan names by key. */
export function interactionIdOfCase(caseKey: string): string {
  const plan = JSON.parse(readFileSync("data/synthetic/config/role-lens-plan.json", "utf8")) as { interactions: PlannedInteraction[]; reusedDrafts: Array<{ caseKey: string; interactionPlanKey: string }> };
  // A case is one of the plan's own interactions, or one of F-016's drafts it reuses (named by the interaction plan's key).
  const reused = plan.reusedDrafts.find((one) => one.caseKey === caseKey);
  const planned = reused === undefined
    ? plan.interactions.find((one) => one.key === caseKey)
    : (JSON.parse(readFileSync("data/synthetic/config/interaction-plan.json", "utf8")) as { interactions: PlannedInteraction[] }).interactions.find((one) => one.key === reused.interactionPlanKey);
  if (planned === undefined) throw new Error(`role-lens-test-unknown-draft ${caseKey}`);
  const rows = (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: PackRow[] }).records;
  const row = rows.find((one) => one.mockSeedForm?.srih_subject === planned.subject);
  const id = row?.mockSeedForm === undefined ? undefined : rowIdOf(row.mockSeedForm);
  if (id === undefined) throw new Error(`role-lens-test-draft-not-in-pack ${caseKey}`);
  return id.toLowerCase();
}

export interface AiSettingsChange { peopleMode?: "off" | "suggest"; rolesMode?: "off" | "suggest"; aiSwitch?: "on" | "off" }

/** Sets the AI switch and the two capture field modes as the hub administrator; throws when a change is refused. */
export async function changeAiSettings(system: StartedSystem, change: AiSettingsChange): Promise<void> {
  const administrator = seededUsers().find((user) => user.roles.includes("hub_administrator"))!.hubUserId;
  const token = await system.tokenFor(administrator);
  const sent: Array<[string, unknown]> = [];
  if (change.peopleMode !== undefined) sent.push(["/api/v1/ai/field-modes/capture-item/people", { mode: change.peopleMode }]);
  if (change.rolesMode !== undefined) sent.push(["/api/v1/ai/field-modes/capture-item/roles", { mode: change.rolesMode }]);
  if (change.aiSwitch !== undefined) sent.push(["/api/v1/ai/switch", { enabled: change.aiSwitch === "on" }]);
  for (const [path, body] of sent) {
    const reply = await callBackend(system, token, "PUT", path, { body });
    if (reply.status !== 200) throw new Error(`role-lens-test-settings ${path} answered ${reply.status}: ${reply.text}`);
  }
}
