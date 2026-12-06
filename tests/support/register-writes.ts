// F-014 T018: what the register's write and duplicate tests share. It calls the five write-side doors T019 builds
// (createPerson, updatePerson, createOrganisation, updateOrganisation, checkDuplicates) on a started system as a seeded
// user, works out what F-006 says each user may do (its own `decideAction` and `ROLE_RIGHTS`, never a list written
// here), and rebuilds the register answer key's duplicate inputs from the pack's plan, cast and records seed.
// Test-only: nothing here is loaded by the hub or a mock (tests/security/answer-key-not-loaded.test.ts).
import { randomUUID } from "node:crypto";
import { fromRow } from "../../connectors/record-store/mapping";
import { createDirectorySyncCallContext, type InternalPersonFields } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { loadRegisterInputs } from "../../data/synthetic/register-items";
import { seededUserOf, seededUsers } from "../../data/synthetic/seeded-users";
import { decideAction, type RecordFacts, type UserAccess } from "../../packages/access-model";
import type { RoleId, Scope, Sensitivity } from "../../packages/access-model";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { isArchived, seedTable, userMayOpen, type SeedRow } from "./register-doors";

// ----- the doors -----

export interface WriteHeaders {
  /** The Idempotency-Key; a new one when not given. `null` sends none. */
  key?: string | null;
  /** The If-Match version. */
  version?: string;
  requestId?: string;
}

function headersOf(options: WriteHeaders): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.key !== null) headers["idempotency-key"] = options.key ?? randomUUID();
  if (options.version !== undefined) headers["if-match"] = options.version;
  return headers;
}

export const registerWrites = {
  createPerson: (system: StartedSystem, token: string, body: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", "/api/v1/register/people", { body, headers: headersOf(options), requestId: options.requestId }),
  updatePerson: (system: StartedSystem, token: string, id: string, body: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "PATCH", `/api/v1/register/people/${id}`, { body, headers: headersOf(options), requestId: options.requestId }),
  createOrganisation: (system: StartedSystem, token: string, body: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", "/api/v1/register/organisations", { body, headers: headersOf(options), requestId: options.requestId }),
  updateOrganisation: (system: StartedSystem, token: string, id: string, body: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "PATCH", `/api/v1/register/organisations/${id}`, { body, headers: headersOf(options), requestId: options.requestId }),
  // The two reference-value doors (T035): a new value of a list, and a rename or retire on the value's version.
  addReferenceValue: (system: StartedSystem, token: string, list: string, body: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", `/api/v1/register/reference-values/${list}`, { body, headers: headersOf(options), requestId: options.requestId }),
  changeReferenceValue: (system: StartedSystem, token: string, list: string, id: string, body: unknown, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "PATCH", `/api/v1/register/reference-values/${list}/${id}`, { body, headers: headersOf(options), requestId: options.requestId }),
  checkDuplicates: (system: StartedSystem, token: string, body: unknown, requestId?: string): Promise<DoorReply> =>
    callBackend(system, token, "POST", "/api/v1/register/duplicate-check", { body, requestId }),
  // The two state doors take no body: the path and the version say all (T029, T033).
  archiveStakeholder: (system: StartedSystem, token: string, kind: "people" | "organisations", id: string, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", `/api/v1/register/${kind}/${id}/archive`, { headers: headersOf(options), requestId: options.requestId }),
  confirmStakeholder: (system: StartedSystem, token: string, kind: "people" | "organisations", id: string, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", `/api/v1/register/${kind}/${id}/confirm`, { headers: headersOf(options), requestId: options.requestId }),
};

/** The records mock's store writes for some request ids: a change set or a single write, nothing read. */
export function storeWrites(system: StartedSystem, requestIds: readonly string[]) {
  // A change set is one store call; the mock also notes each write inside it (`applyChangeSet:write:…`), not counted.
  return system.records.requestLog().filter((entry) => requestIds.includes(entry.requestIdentifier)
    && ((entry.outcome.startsWith("applyChangeSet") && !entry.outcome.startsWith("applyChangeSet:write:")) || entry.outcome.startsWith("writeRecord")));
}

// ----- what F-006 says a seeded user may do -----

/** A seeded user's access as F-006 works it out (roles, scopes, clearance), for `decideAction`. */
export function accessOfSeeded(hubUserId: string): UserAccess {
  const user = seededUserOf(hubUserId);
  if (!user) throw new Error(`No seeded user ${hubUserId}.`);
  return {
    hubUserId: user.hubUserId, roles: user.roles as RoleId[], scopes: [...user.scopes], clearance: { ...user.clearance },
    holdsColumnProfile: user.holdsColumnProfile, hubWideClearance: user.hubWideClearance, hiddenFields: [],
  };
}

/** The facts of a record about to be made by this user, who is its primary owner (FR-014): F-006's create decision. */
export function proposedFacts(kind: "person" | "organisation", scope: Scope, sensitivity: Sensitivity, owner: string): RecordFacts {
  return {
    table: kind === "person" ? "contact" : "account", kindClass: "business", scope, sensitivity,
    responsiblePerson: owner, hasParent: false, isLink: false, ...(kind === "person" ? { personType: "external" } : {}),
  };
}

/** A stored row's facts, from the seed, for F-006's edit decision. */
export function factsOfSeed(row: SeedRow): RecordFacts {
  const fields = fromRow(row.entitySet === "contacts" ? "person" : "organisation", row.row);
  return {
    table: row.entitySet === "contacts" ? "contact" : "account", kindClass: "business",
    scope: row.record.scope as Scope, sensitivity: row.record.sensitivity as Sensitivity,
    responsiblePerson: typeof fields.responsiblePerson === "string" ? fields.responsiblePerson : undefined,
    hasParent: false, isLink: false, personType: typeof fields.personType === "string" ? fields.personType : undefined,
    verified: typeof fields.verified === "boolean" ? fields.verified : undefined,
  };
}

export const mayDo = (hubUserId: string, action: "create" | "edit" | "delete" | "approve", facts: RecordFacts): boolean =>
  decideAction(accessOfSeeded(hubUserId), action, facts).allowed;

/** One seeded user for each different set of roles, so every role's right is tried once (and no user twice). */
export function oneUserPerRoleSet(): string[] {
  const seen = new Set<string>();
  const users: string[] = [];
  for (const user of seededUsers()) {
    const roles = [...user.roles].sort().join(",");
    if (seen.has(roles)) continue;
    seen.add(roles);
    users.push(user.hubUserId);
  }
  return users;
}

/** The scope a user creates in (their first) and the lowest level, which every user of the scope is cleared for. */
export function creationScopeOf(hubUserId: string): { scope: "network" | "retail-facing"; sensitivity: Sensitivity } {
  const user = seededUserOf(hubUserId)!;
  return { scope: user.scopes[0] ?? "network", sensitivity: "general" };
}

/** An active organisation of a scope that the user may open, or undefined. */
export function organisationUserMayOpen(hubUserId: string, scope?: string): SeedRow | undefined {
  return seedTable("accounts").find((row) => !isArchived(row) && userMayOpen(hubUserId, row) && (scope === undefined || row.record.scope === scope));
}

/** An organisation the user may not open (hidden), when the seed has one. */
export function organisationHiddenFrom(hubUserId: string): SeedRow | undefined {
  return seedTable("accounts").find((row) => !isArchived(row) && !userMayOpen(hubUserId, row));
}

/** An active external person the user may open, optionally one F-006 lets them edit (or not). */
export function externalPersonFor(hubUserId: string, editable?: boolean): SeedRow | undefined {
  return seedTable("contacts").find((row) => !isArchived(row) && row.row.srih_persontype !== "internal" && userMayOpen(hubUserId, row)
    && (editable === undefined || mayDo(hubUserId, "edit", factsOfSeed(row)) === editable));
}

/** A new external person's create body, under an organisation, with invented names marked as test data. */
export function newPersonBody(organisation: string, scope: string, sensitivity: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const tag = randomUUID().slice(0, 8);
  return {
    personType: "external", givenName: "Testing", familyName: `Register ${tag}`, organisation,
    positionTitle: "Test position", workEmail: `register.${tag}@gov-sim.example`, scope, sensitivity, ...extra,
  };
}

/** A new organisation's create body, its group, type and status copied from a seeded organisation. */
export function newOrganisationBody(template: SeedRow, scope: string, sensitivity: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  // Some older seeded organisations hold a word ("agency", "active") where the register holds a reference value's id.
  // The contract takes ids only, so such a template's references are taken from a register organisation instead.
  const referencesOf = (row: SeedRow) => fromRow("organisation", row.row);
  const isUuid = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  const usable = (row: SeedRow) => ["group", "organisationType", "status"].every((field) => isUuid(referencesOf(row)[field]));
  const fields = referencesOf(usable(template) ? template : seedTable("accounts").find(usable)!);
  return {
    name: `Test organisation ${randomUUID().slice(0, 8)}`, group: fields.group, organisationType: fields.organisationType,
    organisationStatus: fields.status, scope, sensitivity, ...extra,
  };
}

/** A row as stored, in canonical field names, read past every rule (the mock's test hook). */
export function storedPerson(system: StartedSystem, id: string): Record<string, unknown> | undefined {
  const row = system.records.readRow("contacts", id);
  return row === undefined ? undefined : fromRow("person", row);
}
export function storedOrganisation(system: StartedSystem, id: string): Record<string, unknown> | undefined {
  const row = system.records.readRow("accounts", id);
  return row === undefined ? undefined : fromRow("organisation", row);
}

// ----- the answer key's duplicate inputs (FR-008, FR-030 item 5) -----

export interface DuplicateRequest { kind: "person" | "organisation"; exceptId?: string; fullName?: string; workEmail?: string; organisation?: string; name?: string }

/** The duplicate-check request of one planned input, rebuilt as the key generator built it (register-answer-key.ts). */
export function duplicateRequestOf(inputId: string): DuplicateRequest {
  const { plan, cast } = loadRegisterInputs();
  const input = plan.duplicateInputs.find((candidate) => candidate.inputId === inputId);
  if (!input) throw new Error(`No planned duplicate input ${inputId}.`);
  if (input.kind === "organisation") return { kind: "organisation", name: input.likeOrganisation };
  const personOf = (castId: string) => {
    const name = cast.find((person) => person.personId === castId)?.inventedName;
    const row = seedTable("contacts").find((candidate) => candidate.row.fullname === name);
    if (!row) throw new Error(`No seeded person for cast ${castId}.`);
    return fromRow("person", row.row);
  };
  const like = personOf(input.likePersonId!);
  const unit = input.unit
    ? seedTable("accounts").find((row) => row.row.name === input.unit || row.row.srih_earliername === input.unit)?.id
    : String(like.organisation);
  if (!unit) throw new Error(`No seeded organisation ${input.unit}.`);
  // The look-alike pair: the other look-alike saved again, with its own name and its id as `exceptId`.
  const lookAlike = input.lookAlikeOf ? personOf(input.lookAlikeOf) : undefined;
  return {
    kind: "person", fullName: String((lookAlike ?? like).fullName), organisation: unit,
    ...(lookAlike ? { exceptId: String(lookAlike.id) } : {}),
    ...(input.sameEmail ? { workEmail: String(like.workEmail) } : {}),
  };
}

/** The same request with letter case changed and spaces around each text (FR-008: both are ignored). */
export function withCaseAndSpaces(request: DuplicateRequest): DuplicateRequest {
  const shout = (text: string | undefined) => (text === undefined ? undefined : `  ${text.toUpperCase()}  `);
  return { ...request, fullName: shout(request.fullName), workEmail: shout(request.workEmail), name: shout(request.name) };
}

// ----- an internal person, as the directory sync writes one (T031 builds the sync; this writes one directly) -----

/**
 * Writes one internal person through CON-08 under the directory sync's own call context (RS-18), as T031's sync will.
 * Test-only: it takes the records run's directory-sync token from the started system, which no door can reach.
 */
export async function writeInternalPerson(system: StartedSystem, fields: InternalPersonFields): Promise<string> {
  const run = system.recordsMock.run as unknown as { directorySyncToken: string };
  const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
  const context = createDirectorySyncCallContext("records-directory-sync", run.directorySyncToken, createRequestContext());
  const written = await connector.writeInternalPerson(context, fields);
  if (written.status !== "success") throw new Error(`The internal person was not written: ${written.error.category}.`);
  return written.value.id;
}
