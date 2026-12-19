// The caller's Teams choices, one per kind of notification (F-032 FR-015, FR-016, T078; rule RS-51). A choice is the caller's own row,
// read and written as the caller. A kind with no row of its own shows the administrator's default (F-034). Risk escalation is always
// on and fixed: it is never read from a row and never accepted in the input (FS 6.17).
// The job reads the choice when it sends, so a saved change takes effect for the next send with nothing else to do.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { definitionOf } from "../../../../packages/settings-catalogue";
import { NOTIFICATION_NAMESPACE, uuidV5 } from "../../../../packages/notification-rules/event-keys";
import { channelSettingKeyOf, teamsDefaultIsOn } from "../../../../packages/notification-rules/channel-defaults";
import { FIXED_ON_KIND, NOTIFICATION_KINDS, type NotificationKind } from "../../../../packages/notification-rules/kinds";
import { listRecords } from "../access/access-reads";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import type { Read } from "./list";

/** The kinds a person may turn Teams on or off for: every kind but risk escalation. */
export const TEAMS_KINDS: readonly NotificationKind[] = NOTIFICATION_KINDS.filter((kind) => kind !== FIXED_ON_KIND);

export interface ChannelChoice {
  kind: NotificationKind;
  teams: boolean;
  source: "own" | "default" | "fixed";
}

/** The id of one user's choice for one kind: one row each, so a repeat saves over it and never adds a second. */
export const choiceRowId = (user: string, kind: NotificationKind): string => uuidV5(`${user.toLowerCase()}:${kind}`, NOTIFICATION_NAMESPACE);

/** The caller's own choice rows. `user` is written last, so no caller of this file can ask for another person's. */
async function ownChoiceRows(reader: RegisterReader): Promise<Read<StoredRecord[]>> {
  const listed = await listRecords(reader.request, "notification-choice", { where: { user: reader.request.caller.objectId }, fields: ["user", "kind", "teams"], pageSize: 100 });
  return listed.status === "failure" ? { ok: false, failure: listed } : { ok: true, value: listed.value.records };
}

/** The administrator default for a kind: the stored setting, or the catalogue's own default when the hub has no row for it. */
async function defaultIsOn(reader: RegisterReader, kind: NotificationKind): Promise<boolean> {
  const key = channelSettingKeyOf(kind);
  const stored = await reader.settingText(key);
  const catalogue = definitionOf(key)?.fsDefault;
  return teamsDefaultIsOn(stored ?? (typeof catalogue === "string" ? catalogue : undefined));
}

export async function readChoices(reader: RegisterReader): Promise<Read<ChannelChoice[]>> {
  const own = await ownChoiceRows(reader);
  if (!own.ok) return own;
  const choices: ChannelChoice[] = [];
  for (const kind of NOTIFICATION_KINDS) {
    if (kind === FIXED_ON_KIND) { choices.push({ kind, teams: true, source: "fixed" }); continue; }
    const row = own.value.find((candidate) => candidate.kind === kind);
    choices.push(row === undefined ? { kind, teams: await defaultIsOn(reader, kind), source: "default" } : { kind, teams: row.teams === true, source: "own" });
  }
  return { ok: true, value: choices };
}

export interface ChoiceInput {
  kind: NotificationKind;
  teams: boolean;
}

export type CheckedChoices = { ok: true; value: ChoiceInput[] } | { ok: false; field: string; detail?: string };

/**
 * The input of a save: 1 to 5 choices, one per kind, each only `kind` and `teams`. Risk escalation is refused with its own reason, so
 * the screen can say why (Story 6 scenario 5); every other fault names its field and nothing the caller sent.
 */
export function checkedChoices(body: unknown): CheckedChoices {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, field: "body" };
  const keys = Object.keys(body);
  const list = (body as { choices?: unknown }).choices;
  if (keys.length !== 1 || keys[0] !== "choices" || !Array.isArray(list) || list.length < 1 || list.length > 5) return { ok: false, field: "choices" };
  const seen = new Set<string>();
  const value: ChoiceInput[] = [];
  for (const entry of list) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return { ok: false, field: "choices" };
    const { kind, teams, ...extra } = entry as Record<string, unknown>;
    if (Object.keys(extra).length > 0 || typeof teams !== "boolean") return { ok: false, field: "choices" };
    if (kind === FIXED_ON_KIND) {
      return { ok: false, field: "kind", detail: "risk_escalation_fixed: Risk escalation is always sent to Teams and cannot be turned off." };
    }
    if (typeof kind !== "string" || !TEAMS_KINDS.includes(kind as NotificationKind) || seen.has(kind)) return { ok: false, field: "kind" };
    seen.add(kind);
    value.push({ kind: kind as NotificationKind, teams });
  }
  return { ok: true, value };
}

/** Saves the choices as the caller: a row each, created or changed on the version just read, all together when there are two or more. */
export async function saveChoices(reader: RegisterReader, input: readonly ChoiceInput[], now: Date): Promise<Read<null>> {
  const own = await ownChoiceRows(reader);
  if (!own.ok) return own;
  const user = reader.request.caller.objectId;
  const writes: ChangeSetWrite[] = input.map(({ kind, teams }) => {
    const id = choiceRowId(user, kind);
    const existing = own.value.find((row) => row.id.toLowerCase() === id);
    const changedOn = now.toISOString();
    return existing === undefined
      ? { action: "create", table: "notification-choice", id, fields: { user, kind, teams, changedOn, scope: "hub-wide", sensitivity: "general" } }
      : { action: "update", table: "notification-choice", id, version: existing.version, changes: { teams, changedOn } };
  });
  const [only] = writes;
  const written = await withChangeLogged<unknown>(reader.request, {
    operation: "saveMyNotificationChoices", action: "edit", storeTable: storeTableOf("notification-choice"), id: undefined,
    call: () => (only.action === "create" && writes.length === 1
      ? reader.request.store.createRecord(only.table, only.fields, only.id)
      : only.action === "update" && writes.length === 1
        ? reader.request.store.updateRecord(only.table, only.id, only.version, only.changes)
        : reader.applyChangeSet(writes)),
  });
  return written.status === "failure" ? { ok: false, failure: written as ConnectorFailureResult } : { ok: true, value: null };
}
