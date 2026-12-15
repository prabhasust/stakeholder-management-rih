// F-016 T021: what the interaction write tests share. It calls the doors T022 builds (createInteraction,
// updateInteraction, getInteraction, refuseHardDelete) on a started system, finds seeded people, roles and topics by
// what they are (never by a name written here), and reads rows as stored past every rule (the mock's test hook).
// Test-only: nothing here is loaded by the hub or a mock (tests/security/answer-key-not-loaded.test.ts).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { fromRow } from "../../connectors/record-store/mapping";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { decideAction } from "../../packages/access-model";
import { factsOf } from "../../services/bff/src/access/record-facts";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { accessOfSeeded } from "./register-writes";
import { isArchived, seedTable, userMayOpen, type SeedRow } from "./register-doors";
import { interactionPlan, PATHS, recordsOf } from "./interaction-pack";

export interface WriteOptions {
  /** The Idempotency-Key; a new one when not given. `null` sends none. */
  key?: string | null;
  /** The If-Match version. */
  version?: string;
  requestId?: string;
}

function headersOf(options: WriteOptions): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.key !== null) headers["idempotency-key"] = options.key ?? randomUUID();
  if (options.version !== undefined) headers["if-match"] = options.version;
  return headers;
}

export const interactionWrites = {
  create: (system: StartedSystem, token: string, body: unknown, options: WriteOptions = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", "/api/v1/interactions", { body, headers: headersOf(options), requestId: options.requestId }),
  update: (system: StartedSystem, token: string, id: string, body: unknown, options: WriteOptions = {}): Promise<DoorReply> =>
    callBackend(system, token, "PATCH", `/api/v1/interactions/${id}`, { body, headers: headersOf(options), requestId: options.requestId }),
  /** The owner confirms a draft. No body: the status is the only thing that changes. */
  confirm: (system: StartedSystem, token: string, id: string, options: WriteOptions = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", `/api/v1/interactions/${id}/confirm`, { headers: headersOf(options), requestId: options.requestId }),
  get: (system: StartedSystem, token: string, id: string, requestId?: string): Promise<DoorReply> =>
    callBackend(system, token, "GET", `/api/v1/interactions/${id}`, { requestId }),
  hardDelete: (system: StartedSystem, token: string, id: string): Promise<DoorReply> =>
    callBackend(system, token, "DELETE", `/api/v1/interactions/${id}`, {}),
  /** Archive or soft delete (T035). `removal` is the kind the contract names: `archived` or `soft-deleted`. */
  remove: (system: StartedSystem, token: string, id: string, body: unknown, options: WriteOptions = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", `/api/v1/interactions/${id}/removal`, { body, headers: headersOf(options), requestId: options.requestId }),
  restore: (system: StartedSystem, token: string, id: string, options: WriteOptions = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", `/api/v1/interactions/${id}/restore`, { headers: headersOf(options), requestId: options.requestId }),
  /** The restore list (T035): the interactions of one removal kind. */
  listRemoved: (system: StartedSystem, token: string, query: string, requestId?: string): Promise<DoorReply> =>
    callBackend(system, token, "GET", `/api/v1/interactions/removed${query === "" ? "" : `?${query}`}`, { requestId }),
};

/** The version a stored interaction is at, read past every rule: a removed interaction is on no page a test could read it from. */
export const storedVersionOf = (system: StartedSystem, id: string): string => system.records.readVersion("srih_interactions", id) ?? "no-version";

/** The removal cases of the answer key (FR-032): what each seeded user's steps on one interaction must come to. */
export interface KeyRemovalStep {
  interaction: string;
  action: "archive" | "soft-delete" | "restore" | "list-removed";
  outcome: { expect: string; field?: string; reason?: string; appearsOn?: string[]; absentFrom?: string[] };
}
export function keyRemovalCases(): Array<{ caseId: string; seededUser: string; steps: KeyRemovalStep[] }> {
  const key = JSON.parse(readFileSync(PATHS.interactionKey, "utf8")) as { entries: Array<{ caseId: string; seededUser: string; removals?: KeyRemovalStep[] }> };
  return key.entries.filter((entry) => entry.removals !== undefined).map((entry) => ({ caseId: entry.caseId, seededUser: entry.seededUser, steps: entry.removals! }));
}

/** The draft cases of the answer key: the drafts a seeded user sees, and what confirming each of the case's drafts gives. */
export interface KeyDraftCase {
  caseId: string;
  seededUser: string;
  draftsSeen: string[];
  confirmations: Array<{ interaction: string; outcome: { expect: string; field?: string; reason?: string } }>;
}
export function keyDraftCases(): KeyDraftCase[] {
  const key = JSON.parse(readFileSync(PATHS.interactionKey, "utf8")) as { entries: Array<Partial<KeyDraftCase>> };
  return key.entries.filter((entry): entry is KeyDraftCase => entry.draftsSeen !== undefined);
}

/** A source the key says opens: the interaction, and the seeded user it opens for. */
export function openedSourceCase(sourceType: "email" | "document"): { seededUser: string; interaction: string } {
  const key = JSON.parse(readFileSync(PATHS.interactionKey, "utf8")) as {
    entries: Array<{ seededUser: string; sources?: Array<{ interaction: string; outcome: string }> }>;
    sources: Array<{ interactionId: string; sourceType: string }>;
  };
  const ofType = new Set(key.sources.filter((source) => source.sourceType === sourceType).map((source) => source.interactionId));
  const found = key.entries.flatMap((entry) => (entry.sources ?? []).map((source) => ({ seededUser: entry.seededUser, ...source })))
    .find((source) => source.outcome === "opened" && ofType.has(source.interaction));
  if (!found) throw new Error(`The key holds no ${sourceType} source that opens.`);
  return { seededUser: found.seededUser, interaction: found.interaction };
}

// ----- what F-006 says a seeded user may do with an interaction -----

export type Scope = "network" | "retail-facing";

/** The scope a user creates in (their first) and the lowest level, which every user of the scope is cleared for. */
export function interactionScopeOf(hubUserId: string): { scope: Scope; sensitivity: "general" } {
  const user = seededUsers().find((candidate) => candidate.hubUserId === hubUserId)!;
  return { scope: (user.scopes[0] as Scope | undefined) ?? "network", sensitivity: "general" };
}

/** Whether F-006 lets the seeded user create an interaction in their own scope. */
export function mayCreateInteraction(hubUserId: string): boolean {
  const { scope, sensitivity } = interactionScopeOf(hubUserId);
  return decideAction(accessOfSeeded(hubUserId), "create", factsOf("interaction", { scope, sensitivity, responsiblePerson: hubUserId })).allowed;
}

/** Every seeded user who may, and who may not, create an interaction. */
export const creators = (): string[] => seededUsers().map((user) => user.hubUserId).filter(mayCreateInteraction);
export const nonCreators = (): string[] => seededUsers().map((user) => user.hubUserId).filter((user) => !mayCreateInteraction(user));

// ----- seeded people, roles, topics and types -----

const isExternal = (row: SeedRow) => row.row.srih_persontype !== "internal";

/** An active external person the user may open, in the user's creation scope when one exists there. */
export function externalPersonOf(hubUserId: string, exceptIds: readonly string[] = []): SeedRow {
  const { scope } = interactionScopeOf(hubUserId);
  const active = seedTable("contacts").filter((row) => !isArchived(row) && isExternal(row) && !exceptIds.includes(row.id));
  const candidates = active.filter((row) => userMayOpen(hubUserId, row));
  // A user who may open no person (a role with no business view) is refused before any person is read, so any person will do.
  const person = candidates.find((row) => row.record.scope === scope) ?? candidates[0] ?? active[0];
  if (!person) throw new Error(`No external person is seeded for ${hubUserId}.`);
  return person;
}

/** An active internal person (our staff; open to every user who may open any business record). */
export function internalPersonOf(hubUserId: string): SeedRow {
  const internal = seedTable("contacts").filter((row) => !isArchived(row) && row.row.srih_persontype === "internal");
  const person = internal.find((row) => userMayOpen(hubUserId, row)) ?? internal[0];
  if (!person) throw new Error("No internal person is seeded.");
  return person;
}

/** A person the user may not open, when the seed has one. */
export function personHiddenFrom(hubUserId: string): SeedRow | undefined {
  return seedTable("contacts").find((row) => !isArchived(row) && !userMayOpen(hubUserId, row));
}

export interface SeededRole { id: string; name: string; side: "stakeholder" | "client"; active: boolean }
export function seededRoles(): SeededRole[] {
  return seedTable("srih_roles").map((row) => {
    const role = fromRow("role", row.row);
    return { id: row.id, name: String(role.name), side: role.side as "stakeholder" | "client", active: role.active !== false };
  });
}
export const activeRole = (side: "stakeholder" | "client", except: readonly string[] = []): SeededRole => seededRoles().find((role) => role.side === side && role.active && !except.includes(role.id))!;
export const retiredRole = (): SeededRole | undefined => seededRoles().find((role) => !role.active);

export interface SeededTopic { id: string; name: string; active: boolean }
export function seededTopics(): SeededTopic[] {
  return recordsOf("srih_topics").map((record) => {
    const topic = fromRow("topic", record.mockSeedForm);
    return { id: String(record.mockSeedForm.srih_topicid), name: String(topic.name), active: topic.active !== false };
  });
}
export const activeTopic = (): SeededTopic => seededTopics().find((topic) => topic.active)!;
export const retiredTopic = (): SeededTopic | undefined => seededTopics().find((topic) => !topic.active);

/** The six default types, and what the pack's setting adds. */
export const DEFAULT_TYPE_CODES = ["meeting", "email", "call", "briefing", "workshop", "informal"] as const;

// ----- request bodies -----

/** A create body that is valid for the user: one external person in a stakeholder role, one internal person as client. */
export function newInteractionBody(hubUserId: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const { scope, sensitivity } = interactionScopeOf(hubUserId);
  return {
    type: "meeting", occurredAt: new Date(Date.now() - 86_400_000).toISOString(), subject: `Test meeting ${randomUUID().slice(0, 8)}`,
    people: [
      { person: externalPersonOf(hubUserId).id, role: activeRole("stakeholder").id },
      { person: internalPersonOf(hubUserId).id, role: activeRole("client").id },
    ],
    scope, sensitivity, ...extra,
  };
}

// ----- rows as stored -----

export function storedInteraction(system: StartedSystem, id: string): Record<string, unknown> | undefined {
  const row = system.records.readRow("srih_interactions", id);
  return row === undefined ? undefined : fromRow("interaction", row);
}

/** Every stored link of an interaction, past every rule. */
export function storedLinksOf(system: StartedSystem, interactionId: string): Array<Record<string, unknown>> {
  return system.records.readRows("srih_links")
    .map((row): Record<string, unknown> => ({ id: row.srih_linkid, ...fromRow("link", row) }))
    .filter((link) => link.artefact === interactionId);
}

/**
 * The version an interaction is at, as a user who may open it sees it. The mock's rows as stored carry no version, so
 * a test that sends If-Match reads it the way a screen does, from the page.
 */
export async function versionSeenBy(system: StartedSystem, hubUserId: string, id: string): Promise<string> {
  const reply = await interactionWrites.get(system, await system.tokenFor(hubUserId), id);
  return String(reply.body.version ?? "no-version-seen");
}

// ----- the answer key's write cases (FR-032) -----

export interface KeyWrite {
  caseId: string;
  seededUser: string;
  input: Record<string, unknown>;
  operation: string;
  outcome: { expect: string; field?: string; reason?: string; appearsOn?: string[]; interactionsCreated?: number };
}

/** Every write the key lists, with the seeded user it is made as. */
export function keyWrites(): KeyWrite[] {
  const key = JSON.parse(readFileSync(PATHS.interactionKey, "utf8")) as { entries: Array<{ caseId: string; seededUser: string; writes?: Array<Omit<KeyWrite, "caseId" | "seededUser">> }> };
  return key.entries.flatMap((entry) => (entry.writes ?? []).map((write) => ({ ...write, caseId: entry.caseId, seededUser: entry.seededUser })));
}

const NO_SUCH_ID = "00000000-0000-4000-8000-00000000dead";

/** The person the plan calls GOV-004: the one the key says the created meeting appears on. */
function planPersonId(code: string): string {
  const created = keyWrites().find((write) => write.operation === "createInteraction" && write.outcome.expect === "created");
  return code === "GOV-004" && created?.outcome.appearsOn?.[0] ? created.outcome.appearsOn[0] : NO_SUCH_ID;
}

/** The request body of one of the key's create forms, for a user, on the run's day (the plan counts days before T). */
export function bodyOfForm(input: Record<string, unknown>, hubUserId: string): Record<string, unknown> {
  const when = input.when as { daysBeforeT: number; time: string };
  const day = new Date(Date.now() - when.daysBeforeT * 86_400_000).toISOString().slice(0, 10);
  const roles = seededRoles();
  const people = (input.people as Array<{ person: string; role: string }>).map((entry) => ({
    person: entry.person === "internal" ? internalPersonOf(hubUserId).id : planPersonId(entry.person),
    role: (roles.find((role) => role.name === entry.role) ?? (entry.role === "client" ? activeRole("client") : undefined))?.id ?? NO_SUCH_ID,
  }));
  const topicIds = ((input.topics as string[] | undefined) ?? []).map((code) => {
    const name = interactionPlan()?.topics.find((topic) => topic.key === code)?.name;
    return seededTopics().find((topic) => topic.name === name)?.id ?? NO_SUCH_ID;
  });
  return {
    type: input.type, occurredAt: `${day}T${when.time}`, subject: input.subject, people, scope: input.scope, sensitivity: input.sensitivity,
    ...(topicIds.length > 0 ? { topics: topicIds } : {}),
  };
}

/** The seeded interaction a plan key stands for, found by its subject in the plan. */
export function seededInteractionOfKey(planKey: string): { id: string; subject: string } {
  const subject = String(interactionPlan()?.interactions.find((interaction) => interaction.key === planKey)?.subject);
  const row = seedTable("srih_interactions").find((candidate) => candidate.row.srih_subject === subject);
  if (!row) throw new Error(`The seed holds no interaction for ${planKey}.`);
  return { id: row.id, subject };
}
