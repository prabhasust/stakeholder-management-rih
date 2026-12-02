// The rules for document labels (FR-018, FR-019, FR-020, FS-ACC-04; OD-3 decisions 2 to 6). Pure: it imports no
// connector, mock, service or HTTP module, so the same rules hold in every mode (ADR-005).
//
// The sensitivity label list and the retention label list are settings a person fills from Purview. The three hub
// levels map one to one to three sensitivity labels. A retention label is applied only if it is on the list, and a
// label that declares a record is never on it, so the hub cannot apply one.
import type { LabelChange, RetentionLabelInfo, SensitivityLevel } from "../ports";

export interface SensitivityLabelSetting {
  id: string;
  name: string;
  level: SensitivityLevel;
}

export interface LabelSettings {
  sensitivityLabels: readonly SensitivityLabelSetting[];
  retentionLabels: readonly RetentionLabelInfo[];
  /** Calls to the metered assign operation allowed in one calendar month (decision 4). */
  monthlyLabelCallCap: number;
}

/** PROPOSAL: a placeholder until the cost owner names a figure. At USD 0.00185 a call this is under two dollars a month. */
export const DEFAULT_MONTHLY_LABEL_CALL_CAP = 1000;

/** Lowest to highest. A label ranks as its level does, so moving to an earlier one is lowering. */
const LEVELS_LOWEST_FIRST: readonly SensitivityLevel[] = ["general", "sensitive", "restricted"];

/** Names the setting that is wrong, so the person fixing the file knows where to look. */
export class LabelSettingsError extends Error {
  public constructor(public readonly field: string, reason: string) {
    super(`Label settings: ${field} ${reason}`);
    this.name = "LabelSettingsError";
  }
}

export type LabelRefusalReason =
  | "nothing_to_apply"
  | "unmapped_sensitivity_label"
  | "retention_label_not_on_list"
  | "no_user_context"
  | "call_cap_reached";

const REFUSAL_MESSAGES: Record<LabelRefusalReason, string> = {
  nothing_to_apply: "The change names no label to apply.",
  unmapped_sensitivity_label: "The sensitivity label is not on the configured list, so it was not applied.",
  retention_label_not_on_list:
    "The retention label is not on the configured list, so it was not applied. The hub never applies a retention label that declares a record.",
  no_user_context: "Labels are applied and read for a signed-in user, and no user token was given.",
  call_cap_reached: "The monthly limit on label calls is reached, so no further label was applied this month.",
};

/** A label change the hub refuses before it calls anyone. The message never holds a label name or a user's text. */
export class LabelRefused extends Error {
  public constructor(public readonly reason: LabelRefusalReason) {
    super(REFUSAL_MESSAGES[reason]);
    this.name = "LabelRefused";
  }
}

type Raw = Record<string, unknown>;

function isObject(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") throw new LabelSettingsError(field, "must be a non-empty text");
  return value;
}

function readSensitivityLabels(value: unknown): SensitivityLabelSetting[] {
  if (!Array.isArray(value)) throw new LabelSettingsError("sensitivityLabels", "must be a list with one label for each level");
  const labels: SensitivityLabelSetting[] = [];
  value.forEach((entry, index) => {
    const field = `sensitivityLabels[${index}]`;
    if (!isObject(entry)) throw new LabelSettingsError(field, "must be an object");
    const level = entry.level;
    if (!LEVELS_LOWEST_FIRST.includes(level as SensitivityLevel)) {
      throw new LabelSettingsError(`${field}.level`, "must be general, sensitive or restricted");
    }
    const label = { id: nonEmptyString(entry.id, `${field}.id`), name: nonEmptyString(entry.name, `${field}.name`), level: level as SensitivityLevel };
    if (labels.some((earlier) => earlier.id === label.id)) throw new LabelSettingsError(`${field}.id`, "is used by another label");
    labels.push(label);
  });
  // One to one: every level has exactly one label (FR-018).
  const everyLevelOnce = LEVELS_LOWEST_FIRST.every((level) => labels.filter((label) => label.level === level).length === 1);
  if (labels.length !== LEVELS_LOWEST_FIRST.length || !everyLevelOnce) {
    throw new LabelSettingsError("sensitivityLabels", "must name exactly one label for each of general, sensitive and restricted");
  }
  return labels;
}

function readRetentionLabels(value: unknown): RetentionLabelInfo[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new LabelSettingsError("retentionLabels", "must be a list");
  return value.map((entry, index) => {
    const field = `retentionLabels[${index}]`;
    if (!isObject(entry)) throw new LabelSettingsError(field, "must be an object");
    // The hub never applies a label that declares a record (decision 5), so such a label cannot be on its list.
    if (entry.declaresRecord === true) throw new LabelSettingsError(`${field}.declaresRecord`, "is a label that declares a record, which the hub never applies");
    return { id: nonEmptyString(entry.id, `${field}.id`), displayName: nonEmptyString(entry.displayName, `${field}.displayName`) };
  });
}

function readCallCap(value: unknown): number {
  if (value === undefined) return DEFAULT_MONTHLY_LABEL_CALL_CAP;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new LabelSettingsError("monthlyLabelCallCap", "must be a positive whole number");
  }
  return value;
}

/** Checks the label settings read from the settings file. A bad value stops start and names the setting. */
export function loadLabelSettings(raw: unknown): LabelSettings {
  if (!isObject(raw)) throw new LabelSettingsError("settings", "must be a JSON object");
  return {
    sensitivityLabels: readSensitivityLabels(raw.sensitivityLabels),
    retentionLabels: readRetentionLabels(raw.retentionLabels),
    monthlyLabelCallCap: readCallCap(raw.monthlyLabelCallCap),
  };
}

export function levelOfSensitivityLabel(settings: LabelSettings, labelId: string): SensitivityLevel | undefined {
  return settings.sensitivityLabels.find((label) => label.id === labelId)?.level;
}

export function sensitivityLabelForLevel(settings: LabelSettings, level: SensitivityLevel): string {
  const label = settings.sensitivityLabels.find((candidate) => candidate.level === level);
  // loadLabelSettings guarantees one label for each level, so this only fails for settings built by hand.
  if (!label) throw new LabelSettingsError("sensitivityLabels", `names no label for ${level}`);
  return label.id;
}

/** True when `nextId` ranks below `currentId`. A label that is not on the list is never lowering: the mapping refusal applies first. */
export function isLowering(settings: LabelSettings, currentId: string, nextId: string): boolean {
  const current = levelOfSensitivityLabel(settings, currentId);
  const next = levelOfSensitivityLabel(settings, nextId);
  if (current === undefined || next === undefined) return false;
  return LEVELS_LOWEST_FIRST.indexOf(next) < LEVELS_LOWEST_FIRST.indexOf(current);
}

/** Refuses, before any call, a change that names a label the hub may not apply (FS-ACC-04, NFR-DAT-03). */
export function assertLabelChangeAllowed(settings: LabelSettings, change: LabelChange): void {
  if (change.sensitivityLabelId === undefined && change.retentionLabelName === undefined) throw new LabelRefused("nothing_to_apply");
  if (change.sensitivityLabelId !== undefined && levelOfSensitivityLabel(settings, change.sensitivityLabelId) === undefined) {
    throw new LabelRefused("unmapped_sensitivity_label");
  }
  if (change.retentionLabelName !== undefined
    && !settings.retentionLabels.some((label) => label.displayName === change.retentionLabelName)) {
    throw new LabelRefused("retention_label_not_on_list");
  }
}
