// The rules for document labels (FR-018, FR-019, FR-020, FS-ACC-04; OD-3 decisions 2 to 6). Pure: it imports no
// connector, mock, service or HTTP module, so the same rules hold in every mode (ADR-005).
//
// The label lists are read in one place only, `../settings.ts` (convergence feedback 2, decision 4). This file holds
// the rules that use them. The three hub levels map one to one to three sensitivity labels. A retention label is
// applied only if it is on the list, and a label that declares a record is never on it, so the hub cannot apply one.
import type { LabelChange, SensitivityLevel } from "../ports";
import { SecuritySettingsError, type SecuritySettings } from "../settings";

/** The part of the security settings the label rules read. A caller passes the whole `SecuritySettings`. */
export type LabelSettings = Pick<SecuritySettings, "sensitivityLabels" | "retentionLabels" | "monthlyLabelCallCap">;

/** Lowest to highest. A label ranks as its level does, so moving to an earlier one is lowering. */
const LEVELS_LOWEST_FIRST: readonly SensitivityLevel[] = ["general", "sensitive", "restricted"];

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

export function levelOfSensitivityLabel(settings: LabelSettings, labelId: string): SensitivityLevel | undefined {
  return settings.sensitivityLabels.find((label) => label.id === labelId)?.level;
}

export function sensitivityLabelForLevel(settings: LabelSettings, level: SensitivityLevel): string {
  const label = settings.sensitivityLabels.find((candidate) => candidate.level === level);
  // `loadSecuritySettings` guarantees one label for each level, so this only fails for settings built by hand.
  if (!label) throw new SecuritySettingsError("sensitivityLabels", `names no label for ${level}`);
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
