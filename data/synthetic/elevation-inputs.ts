// Elevation-request inputs for the privileged access mock, which has no seed (FR-034, FR-004, SYN-PRN-10).
// One input per way User Story 1 can end, each with the outcome, steps and active window the hub must show.
// Minutes are counted from the moment the request is submitted (minute 0).
import type {
  ElevationScenarioInput,
  ElevationStepName,
  GroupSetup,
  PamFault,
  RefusalCode,
  RequestOutcome,
  SiemFault,
  StaffAccount,
} from "./pack-additions-types";

// Placeholder values of the simulation settings file (infra/profiles/proposed/security-settings.simulation.json).
const LISTED_ROLE = "placeholder-support-role-a";
const UNLISTED_ROLE = "placeholder-role-not-listed";
const MAX_ELEVATION_MINUTES = 240;
const APPROVER_GROUP_ID = "placeholder-elevation-approvers";
const SUPPORT_GROUP_ID = "placeholder-ust-support";
const DEFAULT_MINUTES = 60;
const REASON_LIMIT = 500;

const REQUESTER = "STAFF-UST-SUPPORT-01";
const SUPPORT_MEMBER = "STAFF-UST-SUPPORT-02";
const APPROVER = "STAFF-APPROVER-01";
// Approver 2 is also a member of the support group, to prove the hub refuses a member of both groups (US1-5).
const APPROVER_IN_BOTH_GROUPS = "STAFF-APPROVER-02";
const OUTSIDER = "STAFF-ENGAGER-01";

interface Scenario {
  userStory: string;
  outcome: RequestOutcome;
  minutes?: number;
  role?: string;
  reason?: string;
  approver?: string;
  approvalAt?: number;
  endEarlyAt?: number;
  pamFault?: PamFault;
  siemFault?: SiemFault;
  refusal?: RefusalCode;
  steps?: ElevationStepName[];
  refusedAttempts?: number;
}

const AWAITING_STEPS: ElevationStepName[] = ["requested", "tool_accepted"];

function simulatedReason(label: string): string {
  return `SIMULATED DATA: ${label}`;
}

/** A reason of exactly 500 characters, the longest the hub accepts (US1-3, D-RSN). */
function reasonOfLimitLength(): string {
  const prefix = simulatedReason("longest accepted reason ");
  return prefix + "x".repeat(REASON_LIMIT - prefix.length);
}

function stepsFor(scenario: Scenario): ElevationStepName[] {
  if (scenario.steps) return scenario.steps;
  if (scenario.outcome !== "approved") return AWAITING_STEPS;
  const end: ElevationStepName = scenario.endEarlyAt === undefined ? "ended" : "ended_early";
  const removal: ElevationStepName[] = scenario.pamFault === "removal_fails" ? ["removal_failed"] : [];
  return [...AWAITING_STEPS, "approved", "started", end, ...removal];
}

// F-034 CR-08 (data-model 5.1a): the request is submitted this many minutes from 00:00 UTC on the run week's Monday.
// The first is two days before that Monday and each later one is a further two hours earlier, so every request is in
// the past on any start day and the access report periods of the administration answer key can tell them apart.
const FIRST_SUBMITTED_OFFSET_MINUTES = -2880;
const SUBMITTED_STEP_MINUTES = 120;
export const submittedOffsetMinutesOf = (index: number): number => FIRST_SUBMITTED_OFFSET_MINUTES - index * SUBMITTED_STEP_MINUTES;

function toInput(scenario: Scenario, index: number): ElevationScenarioInput {
  const minutes = scenario.minutes ?? DEFAULT_MINUTES;
  const input: ElevationScenarioInput = {
    inputId: `ELEV-IN-${String(index + 1).padStart(3, "0")}`,
    userStory: scenario.userStory,
    requesterPersonId: REQUESTER,
    request: {
      role: scenario.role ?? LISTED_ROLE,
      reason: scenario.reason ?? simulatedReason(`support work ${index + 1}`),
      minutes,
    },
    submittedOffsetMinutes: submittedOffsetMinutesOf(index),
    pamFault: scenario.pamFault ?? "none",
    siemFault: scenario.siemFault ?? "none",
    expectedOutcome: scenario.outcome,
    expectedSteps: stepsFor(scenario),
  };
  if (scenario.approver) input.approverPersonId = scenario.approver;
  if (scenario.approvalAt !== undefined) input.approvalOffsetMinutes = scenario.approvalAt;
  if (scenario.endEarlyAt !== undefined) input.endEarlyOffsetMinutes = scenario.endEarlyAt;
  if (scenario.refusal) input.expectedRefusalCode = scenario.refusal;
  if (scenario.refusedAttempts) input.expectedRefusedAttemptEvents = scenario.refusedAttempts;
  if (scenario.outcome === "approved" && scenario.approvalAt !== undefined) {
    input.expectedActiveWindowMinutes = [scenario.approvalAt, scenario.endEarlyAt ?? scenario.approvalAt + minutes];
  }
  return input;
}

// Order follows User Story 1. The "tool refuses" cases leave the request awaiting approval; the cases that switch the
// tool's approval check off prove that the hub makes the same check itself (D-APR).
// ASSUMPTION: the hub reads a late approval once, after the window has closed, so it refuses it before it lapses the
// request. A read between the end of the window and the late approval would write `lapsed` first and the outcome
// would stay `lapsed` (P-14).
const SCENARIOS: readonly Scenario[] = [
  { userStory: "US1-2", outcome: "awaiting_approval" },
  { userStory: "US1-3", outcome: "awaiting_approval", reason: reasonOfLimitLength() },
  { userStory: "US1-4", outcome: "approved", approver: APPROVER, approvalAt: 5 },
  { userStory: "US1-4", outcome: "approved", approver: APPROVER, approvalAt: 59 },
  { userStory: "US1-5", outcome: "awaiting_approval", approver: SUPPORT_MEMBER, approvalAt: 10, refusedAttempts: 1 },
  { userStory: "US1-5", outcome: "awaiting_approval", approver: REQUESTER, approvalAt: 10, refusedAttempts: 1 },
  { userStory: "US1-5", outcome: "awaiting_approval", approver: APPROVER_IN_BOTH_GROUPS, approvalAt: 10, refusedAttempts: 1 },
  { userStory: "US1-5", outcome: "approval_refused_by_hub", approver: SUPPORT_MEMBER, approvalAt: 10, pamFault: "approval_check_off", refusal: "approver_in_support_group", steps: [...AWAITING_STEPS, "approval_refused_by_hub"] },
  { userStory: "US1-5", outcome: "approval_refused_by_hub", approver: REQUESTER, approvalAt: 10, pamFault: "approval_check_off", refusal: "approver_is_requester", steps: [...AWAITING_STEPS, "approval_refused_by_hub"] },
  { userStory: "US1-5", outcome: "approval_refused_by_hub", approver: APPROVER_IN_BOTH_GROUPS, approvalAt: 10, pamFault: "approval_check_off", refusal: "approver_in_support_group", steps: [...AWAITING_STEPS, "approval_refused_by_hub"] },
  { userStory: "US1-6", outcome: "refused", approver: APPROVER, approvalAt: 10, steps: [...AWAITING_STEPS, "refused"] },
  { userStory: "US1-7", outcome: "lapsed", pamFault: "approval_never_arrives", steps: [...AWAITING_STEPS, "lapsed"] },
  { userStory: "US1-8", outcome: "approved", minutes: 30, approver: APPROVER, approvalAt: 10 },
  { userStory: "US1-9", outcome: "approved", minutes: 30, approver: APPROVER, approvalAt: 10, pamFault: "removal_fails" },
  { userStory: "US1-10", outcome: "approved", approver: APPROVER, approvalAt: 10, endEarlyAt: 30 },
  { userStory: "US1-12", outcome: "refused_at_submission", role: UNLISTED_ROLE, refusal: "role_not_on_list", steps: ["refused_at_submission"] },
  { userStory: "US1-13", outcome: "awaiting_approval", approver: OUTSIDER, approvalAt: 10, refusedAttempts: 1 },
  { userStory: "US1-13", outcome: "approval_refused_by_hub", approver: OUTSIDER, approvalAt: 10, pamFault: "approval_check_off", refusal: "approver_not_in_approver_group", steps: [...AWAITING_STEPS, "approval_refused_by_hub"] },
  { userStory: "US1-14", outcome: "refused_at_submission", minutes: MAX_ELEVATION_MINUTES + 1, refusal: "over_maximum", steps: ["refused_at_submission"] },
  { userStory: "US1-14", outcome: "awaiting_approval", minutes: MAX_ELEVATION_MINUTES },
  { userStory: "US1-15", outcome: "approved", approver: APPROVER, approvalAt: 50 },
  { userStory: "US1-15", outcome: "lapsed", approver: APPROVER, approvalAt: 60, refusedAttempts: 1, steps: [...AWAITING_STEPS, "lapsed"] },
  { userStory: "US1-15", outcome: "lapsed", approver: APPROVER, approvalAt: 61, refusedAttempts: 1, steps: [...AWAITING_STEPS, "lapsed"] },
  { userStory: "US1-15", outcome: "approval_refused_by_hub", approver: APPROVER, approvalAt: 60, pamFault: "approval_check_off", refusal: "approval_after_lapse", steps: [...AWAITING_STEPS, "approval_refused_by_hub"] },
  { userStory: "US1-15", outcome: "approval_refused_by_hub", approver: APPROVER, approvalAt: 61, pamFault: "approval_check_off", refusal: "approval_after_lapse", steps: [...AWAITING_STEPS, "approval_refused_by_hub"] },
  { userStory: "US1-16", outcome: "approved", approver: APPROVER, approvalAt: 10, siemFault: "down" },
  { userStory: "US1-18", outcome: "approved", minutes: 15, approver: APPROVER, approvalAt: 5 },
];

/** Returns the elevation inputs ELEV-IN-001 onward. Each request is made by Support administrator 1. */
export function createElevationInputs(): ElevationScenarioInput[] {
  return SCENARIOS.map(toInput);
}

/** The two groups as the privileged access mock is set up for these inputs, by directory identifier. */
export function createGroupSetup(staff: readonly StaffAccount[]): GroupSetup {
  const directoryIdsOf = (...personIds: string[]): string[] =>
    personIds.map((personId) => {
      const account = staff.find((candidate) => candidate.personId === personId);
      if (!account) throw new Error(`No staff account ${personId}`);
      return account.directoryId;
    });
  return {
    approverGroupId: APPROVER_GROUP_ID,
    approverMembers: directoryIdsOf(APPROVER, APPROVER_IN_BOTH_GROUPS),
    supportGroupId: SUPPORT_GROUP_ID,
    supportMembers: directoryIdsOf(REQUESTER, SUPPORT_MEMBER, APPROVER_IN_BOTH_GROUPS),
  };
}
