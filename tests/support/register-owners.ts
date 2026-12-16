// F-014 T020: what the owner tests share (TS-15 to TS-19, TS-44 door part). It calls the three owner doors T021 builds
// (changePrimaryOwner, addSecondaryOwner, endSecondaryOwner) on a started system as a seeded user, picks seeded users
// by their roles, reads a record's change history the two ways the store gives it (as the audit call context, with the
// values; and as a business user through F-006, without them), and lists a stakeholder's stored owner assignments.
// Test-only: nothing here is loaded by the hub or a mock (tests/security/answer-key-not-loaded.test.ts).
import { randomUUID } from "node:crypto";
import type { AuditedChangeHistoryEntry, ChangeHistoryEntry } from "../../connectors/record-store/mapping";
import { createServiceCallContext, type CallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createAuditCallContext } from "../../connectors/record-store/testing/audit-call-context";
import { createRequestContext } from "../../connectors/shared/request-context";
import { seededUserOf, seededUsers } from "../../data/synthetic/seeded-users";
import { ROLE_RIGHTS, type RoleId } from "../../packages/access-model";
import type { StoredRecord } from "../../connectors/record-store/port";
import { createAccessControlledRecords } from "../../services/bff/src/access/access-controlled-records";
import { createAccessLog } from "../../services/bff/src/access/access-log";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { registerDoors, userMayOpen, type SeedRow } from "./register-doors";
import type { WriteHeaders } from "./register-writes";

export type StakeholderPath = "people" | "organisations";

/** The register path part of a seed row's table. */
export const pathOf = (row: SeedRow): StakeholderPath => (row.entitySet === "contacts" ? "people" : "organisations");
/** The store table of a seed row. */
export const tableOf = (row: SeedRow): "person" | "organisation" => (row.entitySet === "contacts" ? "person" : "organisation");

function headersOf(options: WriteHeaders): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.key !== null) headers["idempotency-key"] = options.key ?? randomUUID();
  if (options.version !== undefined) headers["if-match"] = options.version;
  return headers;
}

export const ownerDoors = {
  changePrimaryOwner: (system: StartedSystem, token: string, kind: StakeholderPath, id: string, user: string, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "PUT", `/api/v1/register/${kind}/${id}/primary-owner`, { body: { user }, headers: headersOf(options), requestId: options.requestId }),
  addSecondaryOwner: (system: StartedSystem, token: string, kind: StakeholderPath, id: string, user: string, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", `/api/v1/register/${kind}/${id}/secondary-owners`, { body: { user }, headers: headersOf(options), requestId: options.requestId }),
  endSecondaryOwner: (system: StartedSystem, token: string, kind: StakeholderPath, id: string, assignmentId: string, options: WriteHeaders = {}): Promise<DoorReply> =>
    callBackend(system, token, "POST", `/api/v1/register/${kind}/${id}/secondary-owners/${assignmentId}/end`, { headers: headersOf(options), requestId: options.requestId }),
};

/** A stakeholder's record page as a user sees it: the person or organisation page door. */
export function pageOf(system: StartedSystem, token: string, row: SeedRow): Promise<DoorReply> {
  return row.entitySet === "contacts" ? registerDoors.getPersonRecord(system, token, row.id) : registerDoors.getOrganisationRecord(system, token, row.id);
}

/** The seeded users whose roles are exactly these (order ignored). */
export function usersWithRoles(roles: readonly RoleId[]): string[] {
  const wanted = [...roles].sort().join(",");
  return seededUsers().filter((user) => [...user.roles].sort().join(",") === wanted).map((user) => user.hubUserId);
}

/**
 * Whether a seeded user holds an "edit by scope" grant: `edit` on the business class with condition `any`, read from
 * F-006's role table. Only such a user may change a primary owner or name another at create (DEC-F014-12, R-03).
 */
export function holdsEditByScope(hubUserId: string): boolean {
  const user = seededUserOf(hubUserId)!;
  return (user.roles as RoleId[]).some((role) => ROLE_RIGHTS[role].edit.some((grant) => grant.kindClass === "business" && grant.condition === "any"));
}

/**
 * A seeded SRIH Relationship Owner who holds a team scope and no "edit by scope" grant. The pack's one user holding
 * only that role may hold no scope, so a user who also holds SRIH Engager may be chosen; neither role changes owners.
 */
export function aRelationshipOwner(): string {
  const owner = seededUsers().find((user) => user.roles.includes("relationship_owner") && user.scopes.length > 0 && !holdsEditByScope(user.hubUserId));
  if (!owner) throw new Error("The pack seeds no Relationship Owner with a team scope.");
  return owner.hubUserId;
}

/** Seeded users who may open the row and are not in `except`: candidates to be named as an owner. */
export function ownersWhoMayOpen(row: SeedRow, except: readonly string[] = []): string[] {
  return seededUsers().map((user) => user.hubUserId).filter((user) => !except.includes(user) && userMayOpen(user, row));
}

/** A seeded user who may not open the row (FR-015's refusal), when there is one. */
export function aUserWhoMayNotOpen(row: SeedRow): string | undefined {
  return seededUsers().map((user) => user.hubUserId).find((user) => !userMayOpen(user, row));
}

/** CON-08 over the started records mock, in simulated mode. */
export function connectorOf(system: StartedSystem): RecordStoreConnector {
  return new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
}

interface RecordsRun { tokens: Record<string, string>; serviceToken: string; auditToken: string }
const runOf = (system: StartedSystem) => system.recordsMock.run as unknown as RecordsRun;

/** A user's own call context to the records mock, with their run-bound token (as the backend's gateway sends it). */
export function userContextOf(system: StartedSystem, hubUserId: string): CallContext {
  return { identity: { kind: "signed-in", reference: hubUserId }, userToken: runOf(system).tokens[hubUserId], requestContext: createRequestContext() };
}

/**
 * The change history of one record read as the audit call context (CON-08, RS-19): who, when and the earlier and new
 * values. Test-only: it takes the records run's `records-audit` token, which no door can reach (DEC-F014-13).
 */
export async function auditedHistoryOf(system: StartedSystem, table: "person" | "organisation" | "interaction" | "link" | "risk" | "follow" | "mention" | "noted-mark" | "activity" | "issue" | "position", id: string): Promise<AuditedChangeHistoryEntry[]> {
  const context = createAuditCallContext("records-audit", runOf(system).auditToken, createRequestContext());
  const history = await connectorOf(system).readChangeHistory(context, table, id);
  if (history.status !== "success") throw new Error(`The audited history could not be read: ${history.error.category}.`);
  return history.value as AuditedChangeHistoryEntry[];
}

/**
 * The change history as a business user gets it: F-006's `readChangeHistory` (access-reads.ts) over the started
 * records mock, with the user's own token. The same function the backend's records doors call.
 */
export async function historyAsUser(system: StartedSystem, hubUserId: string, table: "person" | "organisation", id: string): Promise<ChangeHistoryEntry[]> {
  const connector = connectorOf(system);
  const run = runOf(system);
  const access = createAccessControlledRecords({
    gateway: createRecordsGateway(connector),
    settingsReader: createAccessSettingsReader(),
    accessLog: createAccessLog({
      store: connector,
      serviceContext: (requestId) => createServiceCallContext("BFF-SERVICE-IDENTITY", run.serviceToken, { requestIdentifier: requestId ?? randomUUID() }),
      newId: randomUUID,
    }),
    sendEvents: async () => undefined,
    diagnostics: createAccessDiagnostics(() => undefined),
  });
  const user = seededUserOf(hubUserId)!;
  const records = access.forCaller({
    objectId: hubUserId, tokenGroups: user.groupIds, requestId: randomUUID(), signedInUser: { reference: hubUserId, token: run.tokens[hubUserId] },
  });
  const history = await records.readChangeHistory(table, id);
  if (history.status !== "success") throw new Error(`${hubUserId} could not read the history: ${history.error.category}.`);
  return history.value;
}

/** Changes one stored record as a user through CON-08 (for a change whose own door a later task builds). */
export async function changeAsUser(system: StartedSystem, hubUserId: string, table: "person" | "organisation", id: string, changes: Record<string, unknown>): Promise<void> {
  const connector = connectorOf(system);
  const context = userContextOf(system, hubUserId);
  const read = await connector.readRecord(context, table, id, ["state"]);
  if (read.status !== "success") throw new Error(`${hubUserId} could not read ${table} ${id}: ${read.error.category}.`);
  const written = await connector.updateRecord(context, table, id, read.value.version, changes);
  if (written.status !== "success") throw new Error(`${hubUserId} could not change ${table} ${id}: ${written.error.category}.`);
}

/** A stakeholder's stored owner assignments, read as a user who may open it (the store's own rows, not a page). */
export async function storedAssignmentsOf(system: StartedSystem, hubUserId: string, stakeholderId: string): Promise<StoredRecord[]> {
  const read = await connectorOf(system).listRecords(userContextOf(system, hubUserId), "relationship-assignment", {
    where: { stakeholder: stakeholderId }, fields: ["stakeholder", "internalUser", "assignmentType", "start", "end"], pageSize: 100,
  });
  if (read.status !== "success") throw new Error(`The assignments could not be read: ${read.error.category}.`);
  return read.value.records;
}

/** The current primary-owner assignments among stored ones: no end, or an end after now. */
export function currentPrimaries(assignments: readonly StoredRecord[]): StoredRecord[] {
  return assignments.filter((row) => row.assignmentType === "primary-owner" && (typeof row.end !== "string" || Date.parse(row.end) > Date.now()));
}

/** A reply body without its request id, to compare two refusals. */
export function withoutRequestId(reply: DoorReply): Record<string, unknown> {
  const { requestId: _requestId, ...rest } = reply.body as Record<string, unknown>;
  return rest;
}
