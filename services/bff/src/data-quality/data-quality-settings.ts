// F-031 T064 (FR-010, FR-012, NFR-UX-10; data-model section 2): the settings the Data quality code works from, read as the signed-in
// user: the two review periods, the stale threshold and the four completeness lists. One module reads them, so a person can see in
// one place what happens when one cannot be read.
//   - A setting that cannot be read (no row, text that does not read for its kind, or the store failed) is "unavailable", with its key
//     and the reason. There is never a default or a guessed value (the spec's "no guessed value"): the caller says the information is
//     unavailable and what to do next, and uses nothing in its place.
//   - Each key is read once per request (the answer is kept for the reader), and its unavailability is written as ONE diagnostic line
//     (key and reason only, never a value) the first time in that request, so support is told once, not once per record.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { definitionOf, readStoredSetting } from "../../../../packages/settings-catalogue";
import { settingUnreadableLine } from "../admin/settings-view";
import type { RegisterReader } from "../register/register-reads";
import type { StewardedType } from "./record-flags";

export type UnavailableReason = "missing" | "unreadable" | "store_failure";
export type SettingAnswer<T> = { ok: true; value: T } | { ok: false; key: string; reason: UnavailableReason; failure?: ConnectorFailureResult };

/** Where the one diagnostic line goes: the BFF's log output, as F-006's diagnostics do. A test replaces it. */
export type WriteDiagnostic = (line: string) => void;
const toLog: WriteDiagnostic = (line) => { process.stdout.write(`${line}\n`); };

/** What a request has already read, by reader, so a key is read and reported once per request. */
const kept = new WeakMap<RegisterReader, Map<string, Promise<SettingAnswer<unknown>>>>();

/** The key of the review period of a record type (an issue has none, Q6). */
export const reviewMonthsKey = (type: StewardedType): string | undefined =>
  type === "position" ? "review.months.position" : type === "issue" ? undefined : "review.months.personAndOrganisation";

export const STALE_DAYS_KEY = "stale.days";
export const completenessKey = (type: StewardedType): string => `dataQuality.completeness.${type}`;

/** F-034's one diagnostic line (key, reason, request id; nothing else, NFR-SEC-L01). A failed store read is told as "not readable". */
const lineOf = (reader: RegisterReader, key: string, reason: UnavailableReason): string =>
  settingUnreadableLine({ key, reason: reason === "missing" ? "no_row" : "not_readable" }, reader.request.caller.requestId);

async function readOne(reader: RegisterReader, key: string, write: WriteDiagnostic): Promise<SettingAnswer<unknown>> {
  const unavailable = (reason: UnavailableReason, failure?: ConnectorFailureResult): SettingAnswer<unknown> => {
    write(lineOf(reader, key, reason));
    return { ok: false, key, reason, ...(failure ? { failure } : {}) };
  };
  const definition = definitionOf(key);
  if (definition === undefined) return unavailable("unreadable");
  const text = await reader.readSettingText(key);
  if (!text.ok) return unavailable("store_failure", text.failure);
  if (text.value === undefined) return unavailable("missing");
  const read = readStoredSetting(definition, text.value);
  return read.ok ? { ok: true, value: read.value } : unavailable("unreadable");
}

function settingOf(reader: RegisterReader, key: string, write: WriteDiagnostic): Promise<SettingAnswer<unknown>> {
  const asked = kept.get(reader) ?? new Map<string, Promise<SettingAnswer<unknown>>>();
  kept.set(reader, asked);
  const found = asked.get(key) ?? readOne(reader, key, write);
  asked.set(key, found);
  return found;
}

/** The months between reviews for a record type. A type with no review date (an issue) is "unreadable", never a number. */
export async function readReviewMonths(reader: RegisterReader, type: StewardedType, write: WriteDiagnostic = toLog): Promise<SettingAnswer<number>> {
  const key = reviewMonthsKey(type);
  if (key === undefined) return { ok: false, key: `review.months.${type}`, reason: "unreadable" };
  return await settingOf(reader, key, write) as SettingAnswer<number>;
}

/** The days without contact after which a relationship is stale. */
export async function readStaleDays(reader: RegisterReader, write: WriteDiagnostic = toLog): Promise<SettingAnswer<number>> {
  return await settingOf(reader, STALE_DAYS_KEY, write) as SettingAnswer<number>;
}

/** The default day and time of the weekly digest, in Canberra time (FR-016). */
export function readDigestDayAndTime(reader: RegisterReader, write: WriteDiagnostic = toLog): Promise<SettingAnswer<{ day: string; time: string }>> {
  return settingOf(reader, "notification.digest.dayAndTime", write) as Promise<SettingAnswer<{ day: string; time: string }>>;
}

/** The channel of a user's weekly digest until they choose their own (FR-021). */
export function readDigestDefaultChannel(reader: RegisterReader, write: WriteDiagnostic = toLog): Promise<SettingAnswer<"teams" | "email">> {
  return settingOf(reader, "notification.digest.defaultChannel", write) as Promise<SettingAnswer<"teams" | "email">>;
}

/** The field codes a record of the type must hold to count as complete. */
export async function readCompleteness(reader: RegisterReader, type: StewardedType, write: WriteDiagnostic = toLog): Promise<SettingAnswer<string[]>> {
  return await settingOf(reader, completenessKey(type), write) as SettingAnswer<string[]>;
}
