// The records mock's own reading of two notification settings (F-032 data-model section 6; FR-013, FR-014). A copy, not
// an import of packages/access-model (R-16): the mock is a second, independent reading, so a test that compares the two
// can catch a mistake in either. Early warning only (NFR-INT-11): evidence comes from the real store.
//
// Text a reader is given: the stored text, `undefined` when no row exists (the default applies), or `null` when the
// store could not be read. An unreadable value fails closed: every scope is ring-fenced, and the list shows one day.

export const RING_FENCED_SCOPES_KEY = "notification.ringFencedScopes";
export const LIST_RETENTION_DAYS_KEY = "notification.listRetentionDays";

const DEFAULT_RING_FENCED_SCOPES = ["retail-facing"];
const DEFAULT_LIST_RETENTION_DAYS = 30;
const MAX_LIST_RETENTION_DAYS = 90;
const FAIL_CLOSED_DAYS = 1;
const MAX_RING_FENCED_SCOPES = 20;
const SCOPE_NAME = /^[a-z][a-z0-9-]{0,49}$/;

type StoredSettingText = string | null | undefined;

function parsedText(text: string): unknown {
  try { return JSON.parse(text); } catch { return undefined; }
}

function isScopeList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= MAX_RING_FENCED_SCOPES && new Set(value).size === value.length
    && value.every((scope) => typeof scope === "string" && SCOPE_NAME.test(scope));
}

/** The ring-fenced scopes, or null for "every scope is ring-fenced" when the stored text cannot be read. */
export function readRingFencedScopes(text: StoredSettingText): string[] | null {
  if (text === undefined) return DEFAULT_RING_FENCED_SCOPES;
  const parsed = text === null ? undefined : parsedText(text);
  return isScopeList(parsed) ? parsed : null;
}

/** How many days the in-hub list shows (1 to 90); unreadable gives 1. */
export function readListRetentionDays(text: StoredSettingText): number {
  if (text === undefined) return DEFAULT_LIST_RETENTION_DAYS;
  if (text === null || !/^\d{1,3}$/.test(text)) return FAIL_CLOSED_DAYS;
  const value = Number(text);
  return value >= 1 && value <= MAX_LIST_RETENTION_DAYS ? value : FAIL_CLOSED_DAYS;
}
