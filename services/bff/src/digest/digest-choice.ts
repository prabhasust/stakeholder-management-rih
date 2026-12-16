// F-031 T087 (FR-021; data-model section 1.1; ADR-F031-05, DEC-F031-19): a user's own digest channel and day. One row for each user in
// `srih_digestchoice`, read and written only by its user (the store's owner rule, RS-21, so no door here can reach another user's row; the
// doors have no user in a path or body). A user who has never chosen reads the defaults from the settings `notification.digest.defaultChannel`
// and `notification.digest.dayAndTime`. A save is last write wins: no If-Match, no version in the view.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import { readDigestDayAndTime, readDigestDefaultChannel } from "../data-quality/data-quality-settings";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { DIGEST_DAYS, isDigestDay } from "./digest-window";

export type DigestChannel = "teams" | "email";
export const isDigestChannel = (value: unknown): value is DigestChannel => value === "teams" || value === "email";

export interface DigestChoiceView { channel: DigestChannel; day: string; time: string; chosen: boolean }

/** What a save is given: a channel and a day, nothing else (contract `DigestChoice`). */
export type DigestChoiceInput = { channel: DigestChannel; day: (typeof DIGEST_DAYS)[number] } | { field: string };

export function digestChoiceOf(body: unknown): DigestChoiceInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const sent = body as Record<string, unknown>;
  const stray = Object.keys(sent).find((name) => name !== "channel" && name !== "day");
  if (stray !== undefined) return { field: stray.slice(0, 60) };
  if (!isDigestChannel(sent.channel)) return { field: "channel" };
  if (!isDigestDay(sent.day)) return { field: "day" };
  return { channel: sent.channel, day: sent.day };
}

/** The user's own row, or undefined. The store shows a user no one else's row; the `user` check is a second line of defence. */
async function ownRowOf(reader: RegisterReader, userId: string): Promise<ReadResult<StoredRecord | undefined>> {
  const read = await reader.listAll("digest-choice", { where: { user: userId }, fields: ["user", "channel", "day"] });
  if (!read.ok) return read;
  return { ok: true, value: read.value.rows.find((row) => row.user === userId) };
}

/**
 * The choice in force: the user's own row, else the defaults. `null` when a default the view needs cannot be read (nothing is guessed, A-10).
 * A default is read only when it is used, so a user who chose both is not held up by a setting they do not rely on.
 */
export async function readChoiceView(reader: RegisterReader): Promise<ReadResult<DigestChoiceView | null>> {
  const user = await reader.user();
  const own = await ownRowOf(reader, user.hubUserId);
  if (!own.ok) return own;
  // The time of day is always the setting's: a user chooses a day, not an hour.
  const time = await readDigestDayAndTime(reader);
  if (!time.ok) return time.failure === undefined ? { ok: true, value: null } : { ok: false, failure: time.failure };
  const channel = isDigestChannel(own.value?.channel) ? own.value!.channel : undefined;
  const day = isDigestDay(own.value?.day) ? own.value!.day : undefined;
  if (channel !== undefined && day !== undefined) return { ok: true, value: { channel, day, time: time.value.time, chosen: true } };
  const defaultChannel = await readDigestDefaultChannel(reader);
  if (!defaultChannel.ok) return defaultChannel.failure === undefined ? { ok: true, value: null } : { ok: false, failure: defaultChannel.failure };
  return { ok: true, value: { channel: defaultChannel.value, day: time.value.day, time: time.value.time, chosen: false } };
}

/**
 * Saves the user's choice: the existing row is updated, else one is made. The row's version is read just before the update, so a second
 * save wins over the first whatever version the page held (DEC-F031-19). Both writes are logged before the store is called.
 */
export async function saveChoice(reader: RegisterReader, choice: { channel: DigestChannel; day: string }): Promise<ConnectorResult<unknown>> {
  const user = await reader.user();
  const own = await ownRowOf(reader, user.hubUserId);
  if (!own.ok) return own.failure;
  const table = storeTableOf("digest-choice");
  if (own.value !== undefined) {
    const { id, version } = own.value;
    return withChangeLogged<unknown>(reader.request, {
      operation: "changeDigestChoice", action: "edit", storeTable: table, id, call: () => reader.request.store.updateRecord("digest-choice", id, version, choice),
    });
  }
  const fields = { user: user.hubUserId, ...choice, scope: "hub-wide" as const, sensitivity: "general" as const };
  return withChangeLogged<unknown>(reader.request, {
    operation: "changeDigestChoice", action: "create", storeTable: table, id: undefined,
    newIdOf: (created) => (created as { id: string }).id, call: () => reader.request.store.createRecord("digest-choice", fields),
  });
}
