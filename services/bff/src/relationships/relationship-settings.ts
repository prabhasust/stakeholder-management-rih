// F-025 T015 (FR-010, FR-014, SC-002; contracts/relationship-settings.schema.json): the three settings the relationship
// views read, and the checks a change must pass before it is saved.
//   relationships.priorityWeights  four whole-number weights, 0 to 10, at least one above 0 (FR-010)
//   relationships.attentionStatuses one to four relationship statuses that need attention (FR-014)
//   stale.days                      whole days with no contact before a stakeholder is stale, 1 to 3,650 (FR-014; FS 5.4)
// A row that is missing, or whose stored value does not validate, reads as null and is never repaired: the views then
// answer `settingsReady: false` and order or flag nothing (fail closed). A refusal names the key at fault.

export const RELATIONSHIP_SETTING_KEYS = {
  priorityWeights: "relationships.priorityWeights",
  attentionStatuses: "relationships.attentionStatuses",
  staleDays: "stale.days",
} as const;

/** The four scores of an assessment that carry a weight, in the order the contract lists them. */
export const WEIGHT_KEYS = ["power", "proximity", "interest", "urgency"] as const;
export type WeightKey = (typeof WEIGHT_KEYS)[number];
export type PriorityWeights = Record<WeightKey, number>;

/** The stored relationship statuses an attention setting may name. `not-assessed` is a view value, never stored. */
export const ASSESSED_STATUSES = ["strong", "steady", "cooling", "at-risk"] as const;
export type AssessedStatus = (typeof ASSESSED_STATUSES)[number];

const MAX_WEIGHT = 10;
const MIN_DAYS = 1;
const MAX_DAYS = 3650;

export type Checked<Value> = { ok: true; value: Value } | { ok: false; field: string };

const isWholeNumber = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value);
const isPlainObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);

/** A weights body: exactly the four keys, each a whole number 0 to 10, at least one above 0 (reason weights_invalid). */
export function checkedPriorityWeights(input: unknown): Checked<PriorityWeights> {
  if (!isPlainObject(input)) return { ok: false, field: "weights" };
  const extra = Object.keys(input).find((key) => !(WEIGHT_KEYS as readonly string[]).includes(key));
  if (extra !== undefined) return { ok: false, field: extra.slice(0, 60) };
  for (const key of WEIGHT_KEYS) {
    const weight = input[key];
    if (!isWholeNumber(weight) || weight < 0 || weight > MAX_WEIGHT) return { ok: false, field: key };
  }
  const weights = input as PriorityWeights;
  // A weight set of all zeros would give every stakeholder the same place, so it is refused as a whole.
  if (WEIGHT_KEYS.every((key) => weights[key] === 0)) return { ok: false, field: "weights" };
  return { ok: true, value: Object.fromEntries(WEIGHT_KEYS.map((key) => [key, weights[key]])) as PriorityWeights };
}

/** A statuses body: `{statuses: [...]}`, one to four of the four stored statuses, none twice (reason statuses_invalid). */
export function checkedAttentionStatuses(input: unknown): Checked<AssessedStatus[]> {
  const refused = { ok: false, field: "statuses" } as const;
  if (!isPlainObject(input) || Object.keys(input).some((key) => key !== "statuses")) return refused;
  const { statuses } = input;
  if (!Array.isArray(statuses) || statuses.length < 1 || statuses.length > ASSESSED_STATUSES.length) return refused;
  const known = statuses.every((status) => (ASSESSED_STATUSES as readonly unknown[]).includes(status));
  if (!known || new Set(statuses).size !== statuses.length) return refused;
  return { ok: true, value: statuses as AssessedStatus[] };
}

/** A days body: `{days: n}`, a whole number 1 to 3,650 (reason days_invalid). */
export function checkedStaleDays(input: unknown): Checked<number> {
  const refused = { ok: false, field: "days" } as const;
  if (!isPlainObject(input) || Object.keys(input).some((key) => key !== "days")) return refused;
  const { days } = input;
  return isWholeNumber(days) && days >= MIN_DAYS && days <= MAX_DAYS ? { ok: true, value: days } : refused;
}

/** The three settings as the views use them; null where the row is missing or its value does not validate. */
export interface RelationshipSettings {
  priorityWeights: PriorityWeights | null;
  attentionStatuses: AssessedStatus[] | null;
  staleDays: number | null;
}

function parsedJson(stored: string | undefined): unknown {
  if (stored === undefined) return undefined;
  try {
    return JSON.parse(stored);
  } catch {
    return undefined;
  }
}

const valueOrNull = <Value>(checked: Checked<Value>): Value | null => (checked.ok ? checked.value : null);

/**
 * Reads the three settings from the setting rows the caller read (`key` and `value` of each). The stored value of
 * `stale.days` is the bare integer (as seeded); the door body wraps it as `{days}`.
 */
export function readRelationshipSettings(rows: ReadonlyArray<Readonly<Record<string, unknown>>>): RelationshipSettings {
  const valueOf = (key: string): string | undefined => {
    const row = rows.find((candidate) => candidate.key === key);
    return typeof row?.value === "string" ? row.value : undefined;
  };
  return {
    priorityWeights: valueOrNull(checkedPriorityWeights(parsedJson(valueOf(RELATIONSHIP_SETTING_KEYS.priorityWeights)))),
    attentionStatuses: valueOrNull(checkedAttentionStatuses(parsedJson(valueOf(RELATIONSHIP_SETTING_KEYS.attentionStatuses)))),
    staleDays: valueOrNull(checkedStaleDays({ days: parsedJson(valueOf(RELATIONSHIP_SETTING_KEYS.staleDays)) })),
  };
}
