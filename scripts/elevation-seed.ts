// F-034 CR-08 (data-model 5.1a; test E-34-02): puts the pack's elevation inputs (F-008, `data/synthetic/elevation-inputs.ts`) into the
// elevation store of a backend started in simulated mode, so the access-report page has requests to show. Only simulated mode calls
// this (simulated-elevation-services.ts); a sandbox or live start builds no store at all, so no pack request can be held there.
// Each input becomes one request and its steps. The request is submitted its `submittedOffsetMinutes` from 00:00 UTC on the run
// week's Monday (always in the past, whatever the start day). Nothing here sends an event or calls the privileged access tool.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createElevationInputs } from "../data/synthetic/elevation-inputs";
import type { ElevationScenarioInput } from "../data/synthetic/pack-additions-types";
import { weekStartOf } from "../packages/canonical-model/weeks";
import type { ElevationRequestRecord, ElevationStepRecord } from "../packages/security-domain/src/ports";

const MILLISECONDS_PER_MINUTE = 60_000;
const STAFF_ACCOUNTS = "data/synthetic/generated/pack-additions.json";
/** The step actor when the hub itself wrote the step (F-008 data-model section 2). */
const HUB_SERVICE = "hub-service";
/** How long a request awaits approval before it lapses, when the input does not say (the simulation's one hour). */
const LAPSE_MINUTES = 60;

/** The UUID the contract requires for a request, made from the input id so the same input always has the same request id. */
export function elevationRequestIdOf(inputId: string): string {
  const hex = createHash("sha256").update(`elevation-input:${inputId}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** The directory id of each staff account, by its person id (`STAFF-UST-SUPPORT-01`). */
function directoryIdsOfStaff(): Map<string, string> {
  const pack = JSON.parse(readFileSync(STAFF_ACCOUNTS, "utf8")) as { staffAccounts: Array<{ personId: string; directoryId: string }> };
  return new Map(pack.staffAccounts.map((account) => [account.personId, account.directoryId]));
}

export interface SeededElevation { requests: ElevationRequestRecord[]; steps: ElevationStepRecord[] }

/** The role's scopes and levels as the support-role setting gives them, copied as F-008 copies them when a request is made. */
type RoleRights = (roleId: string) => { scopes: readonly string[]; levels: readonly string[] };

/** One input's request and steps. `runMonday` is the date of the run week's Monday, `YYYY-MM-DD`. */
function oneInput(input: ElevationScenarioInput, runMonday: string, staff: Map<string, string>, rightsOf: RoleRights): { request: ElevationRequestRecord; steps: ElevationStepRecord[] } {
  const submitted = Date.parse(`${runMonday}T00:00:00Z`) + input.submittedOffsetMinutes * MILLISECONDS_PER_MINUTE;
  const at = (minutes: number): string => new Date(submitted + minutes * MILLISECONDS_PER_MINUTE).toISOString();
  const requesterId = staff.get(input.requesterPersonId) ?? input.requesterPersonId;
  const approverId = input.approverPersonId === undefined ? undefined : staff.get(input.approverPersonId) ?? input.approverPersonId;
  const rights = rightsOf(input.request.role);
  const request: ElevationRequestRecord = {
    requestId: elevationRequestIdOf(input.inputId), requesterId, role: input.request.role, scopesOpened: [...rights.scopes],
    levelsOpened: [...rights.levels] as ElevationRequestRecord["levelsOpened"], reason: input.request.reason, requestedMinutes: input.request.minutes, submittedAt: at(0),
  };
  const decidedAt = input.approvalOffsetMinutes ?? 0;
  const endedAt = input.endEarlyOffsetMinutes ?? decidedAt + input.request.minutes;
  const stepAt: Record<string, number> = {
    approved: decidedAt, refused: decidedAt, approval_refused_by_hub: decidedAt, lapsed: input.approvalOffsetMinutes ?? LAPSE_MINUTES,
    started: decidedAt, ended: endedAt, ended_early: endedAt, removal_failed: endedAt,
  };
  const steps = input.expectedSteps.map((step, position): ElevationStepRecord => ({
    stepId: `${request.requestId}:${position}`, requestId: request.requestId, step: step as ElevationStepRecord["step"], at: at(stepAt[step] ?? 0),
    actorId: step === "approved" || step === "refused" || step === "approval_refused_by_hub"
      ? approverId ?? HUB_SERVICE
      : step === "requested" || step === "tool_accepted" || step === "refused_at_submission" ? requesterId : HUB_SERVICE,
    detailCode: (step === "refused_at_submission" || step === "approval_refused_by_hub") ? input.expectedRefusalCode ?? null : null,
  }));
  return { request, steps };
}

/** The requests and steps of every pack input, for the run week whose Monday is `runMonday` (default: this week's). */
export function elevationSeedOf(rightsOf: RoleRights, runMonday: string = weekStartOf(new Date())): SeededElevation {
  const staff = directoryIdsOfStaff();
  const made = createElevationInputs().map((input) => oneInput(input, runMonday, staff, rightsOf));
  return { requests: made.map((entry) => entry.request), steps: made.flatMap((entry) => entry.steps) };
}
