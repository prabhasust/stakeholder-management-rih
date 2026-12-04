// The directory pick-up settings (profile 1.3.0 `directoryPickup` and `jobControl`; data-model §7; CR-F009-02).
// The schema checks each value on its own. This file holds the rules JSON Schema cannot state, each with a test
// (TS-F009-HLT-04): the pick-up must read every group the hub decides on, must never read F-008's support group (Q7),
// and must warn before it refuses (FR-025). A refusal names the setting and never a group id or other value.

/** data-model §7. The defaults are decided (DEC-F009-01): 15, 60, 30, 20, 3. */
export interface DirectoryPickupSettings {
  /** Every group whose membership the hub confirms. A token group not listed here grants nothing. */
  groupIds: string[];
  /** Minutes between scheduled reads, at most 30 so a change is seen well inside the hour (FR-007). */
  everyMinutes: number;
  /** Time of day (UTC, `HH:MM:SSZ`) the schedule counts from. */
  anchor: string;
  /** At or beyond this age, counted from the start of the last successful run, membership confirms nothing (FR-010). */
  membershipMaxAgeMinutes: number;
  /** Minutes since the start of the last successful run before one flow.failed is sent (FR-025, Q6). */
  alertAfterMinutes: number;
  /** Time limit for one read; more than the mock's 10-second slow delay. */
  callTimeLimitSeconds: number;
  /** Retries after a time-out, 429, 503 or 504 only (IA-09). */
  retryLimit: number;
}

/** Where the backend relays job-control operations (DEC-F009-04 option (b), ADR-006). */
export interface JobControlSettings {
  baseUrl: string;
}

/** The parts of the profile the rules below read. */
export interface PickupProfileView {
  mode: string;
  identity: { hubGroupIds: readonly string[]; hubGroupRoles: ReadonlyArray<{ groupId: string }> };
  directoryPickup?: DirectoryPickupSettings;
  jobControl?: JobControlSettings;
}

/** What the rules need from outside the profile: F-008's support group, from the security settings. */
export interface PickupRuleInputs {
  supportGroupId?: string;
}

/** A plain refusal. The caller wraps it in its own error type so the backend's start-up message stays one sentence. */
export class PickupSettingsProblem extends Error {}

// Any loopback address, with either scheme. A hosted backend must never relay job control to itself (T-21).
const LOOPBACK_URL = /^https?:\/\/(localhost|127\.\d{1,3}\.\d{1,3}\.\d{1,3}|\[::1\]|0\.0\.0\.0)([:/?#]|$)/i;

/** The checks for `directoryPickup`. A profile without it passes here; the backend refuses it at start. */
function checkDirectoryPickup(profile: PickupProfileView, inputs: PickupRuleInputs): void {
  const pickup = profile.directoryPickup;
  if (!pickup) return;
  const read = new Set(pickup.groupIds);
  // A hub group the pick-up does not read could never be confirmed, so its members would all be refused.
  if (!profile.identity.hubGroupIds.every((groupId) => read.has(groupId))) {
    throw new PickupSettingsProblem("The setting directoryPickup.groupIds must include every group in identity.hubGroupIds.");
  }
  if (!profile.identity.hubGroupRoles.every((entry) => read.has(entry.groupId))) {
    throw new PickupSettingsProblem("The setting directoryPickup.groupIds must include every group in identity.hubGroupRoles.");
  }
  // Q7: support-group membership is data class `security`; SYS-001 is approved for `general-personal` only.
  if (inputs.supportGroupId !== undefined && read.has(inputs.supportGroupId)) {
    throw new PickupSettingsProblem("The setting directoryPickup.groupIds must not include the support group of the security settings.");
  }
  // FR-025: operations are warned before users are refused, so the alert must come first.
  if (pickup.alertAfterMinutes >= pickup.membershipMaxAgeMinutes) {
    throw new PickupSettingsProblem("The setting directoryPickup.alertAfterMinutes must be less than directoryPickup.membershipMaxAgeMinutes.");
  }
}

/** The check for `jobControl`: a loopback address only in simulated mode (the contract's pattern allows one). */
function checkJobControl(profile: PickupProfileView): void {
  const baseUrl = profile.jobControl?.baseUrl;
  if (baseUrl !== undefined && profile.mode !== "simulated" && LOOPBACK_URL.test(baseUrl)) {
    throw new PickupSettingsProblem(`The setting jobControl.baseUrl must not point at this computer in ${profile.mode} mode.`);
  }
}

const MILLISECONDS_PER_MINUTE = 60_000;
const MILLISECONDS_PER_DAY = 24 * 60 * MILLISECONDS_PER_MINUTE;

/**
 * The latest schedule slot, `anchor + n × everyMinutes`, at or before `time` (data-model §6). The anchor is a time of
 * day in UTC, as F-012 schedules are, so the slots repeat every day from the anchor.
 */
export function slotOf(time: Date, settings: Pick<DirectoryPickupSettings, "anchor" | "everyMinutes">): Date {
  const [hours, minutes, seconds] = settings.anchor.slice(0, 8).split(":").map(Number);
  const anchorOfDay = Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), time.getUTCDate(), hours, minutes, seconds);
  // Before today's anchor, the slots of the day before still run.
  const anchor = anchorOfDay <= time.getTime() ? anchorOfDay : anchorOfDay - MILLISECONDS_PER_DAY;
  const every = settings.everyMinutes * MILLISECONDS_PER_MINUTE;
  return new Date(anchor + Math.floor((time.getTime() - anchor) / every) * every);
}

/** Every rule of data-model §7 that JSON Schema cannot state. Throws PickupSettingsProblem on the first broken rule. */
export function checkPickupSettings(profile: PickupProfileView, inputs: PickupRuleInputs = {}): void {
  checkDirectoryPickup(profile, inputs);
  checkJobControl(profile);
}
