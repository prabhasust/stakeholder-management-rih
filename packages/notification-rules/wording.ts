// Notification wording is fixed text built only of approved placeholders (FR-013, FS-SOC-05). The same pattern is in
// contracts/notification-settings.schema.json; a test keeps the two in step. No AI writes this text.
import type { NotificationKind } from "./kinds";

const PLACEHOLDER = "\\{(?:whatHappened|recordKind|date|title)\\}";
const WORDING_PATTERN = new RegExp(`^${PLACEHOLDER}(?: ${PLACEHOLDER})*$`);
export const WORDING_MAX_LENGTH = 200;

/** The wording every kind starts with, and the one used when a stored wording cannot be read (data-model section 6). */
export const BUILT_IN_WORDING = "{whatHappened} {recordKind} {date}";

/**
 * The key of a kind's wording setting. F-034's setting keys allow no hyphen (`^[a-z][a-zA-Z0-9.]*$`), so the kind is
 * written in camel case, as F-034's own `notification.default.commitmentDue` is: `commitment-reminder` becomes `commitmentReminder`.
 */
export function wordingSettingKey(kind: NotificationKind): string {
  const camel = kind.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase());
  return `notification.wording.${camel}`;
}

export type WordingCheck = { ok: true } | { ok: false; field: "value"; reason: string };

export function checkWording(text: string): WordingCheck {
  if (text.length === 0 || text.length > WORDING_MAX_LENGTH) {
    return { ok: false, field: "value", reason: `Wording must be 1 to ${WORDING_MAX_LENGTH} characters.` };
  }
  if (!WORDING_PATTERN.test(text)) {
    return { ok: false, field: "value", reason: "Wording may hold only the placeholders {whatHappened}, {recordKind}, {date} and {title}, each separated by one space." };
  }
  return { ok: true };
}

export interface WordingChangeRequest {
  kind: NotificationKind;
  oldValue: string;
  newValue: string;
  who: string;
  when: string;
}

export interface WordingAuditEntry {
  setting: string;
  who: string;
  when: string;
  oldValue: string;
  newValue: string;
}

export type WordingChange = { ok: true; audit: WordingAuditEntry } | { ok: false; field: "value"; reason: string };

/** Checks a change and, when it is accepted, builds the audit entry F-034's `changeSetting` records (who, when, old, new). */
export function changeWording(request: WordingChangeRequest): WordingChange {
  const checked = checkWording(request.newValue);
  if (!checked.ok) return checked;
  return {
    ok: true,
    audit: {
      setting: wordingSettingKey(request.kind),
      who: request.who,
      when: request.when,
      oldValue: request.oldValue,
      newValue: request.newValue,
    },
  };
}
