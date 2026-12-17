// Test support for F-014's change to the record store (CR-F014-01): the records mock and CON-08 started together, the
// two new call contexts (the directory sync's and the audit call context), and readers that take every test value
// from the pack's records seed, so no test writes a hand-made record (tasks.md "Rules that apply to every task").
import { randomUUID } from "node:crypto";
import { fromRow } from "../../connectors/record-store/mapping";
import { createDirectorySyncCallContext, type DirectorySyncCallContext, type RecordFields } from "../../connectors/record-store/port";
import { createAuditCallContext } from "../../connectors/record-store/testing/audit-call-context";
import type { AuditCallContext } from "../../connectors/record-store/port";
import type { RecordStoreConnectorSettings } from "../../connectors/record-store/settings";
import { createRequestContext, type RequestContext } from "../../connectors/shared/request-context";
import type { TableName } from "../../packages/canonical-model/types";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startConnectorHarness, type ConnectorHarness } from "./records-connector-harness";
import { loadRecordsSeed, type SeedRecord } from "./records-fixtures";
import type { StartOptions } from "./records-mock-client";
import { BRIEFING_ROW_ITEM_ID } from "../../mocks/record-store/briefing-rows";

/** The seeded S&E lead alias, who may see every scope and level (data/synthetic/seeded-user-aliases.ts). */
export const LEAD = "SEED-USER-004";

export interface RegisterStoreHarness extends ConnectorHarness {
  /** The audit call context, with the run-bound `records-audit` token (RS-19). Made only in contract tests. */
  audit(requestIdentifier?: string): AuditCallContext;
  /** The directory sync's call context, with the run-bound `records-directory-sync` token (RS-18). */
  directorySync(requestIdentifier?: string): DirectorySyncCallContext;
}

export async function startRegisterStoreHarness(
  mockOptions: StartOptions = {},
  settings: Partial<RecordStoreConnectorSettings> = {},
): Promise<RegisterStoreHarness> {
  const harness = await startConnectorHarness(mockOptions, settings);
  const run = harness.running.run;
  return {
    ...harness,
    audit: (requestIdentifier) => createAuditCallContext("records-audit", run.auditToken, requestContextWith(requestIdentifier)),
    directorySync: (requestIdentifier) => createDirectorySyncCallContext("records-directory-sync", run.directorySyncToken, requestContextWith(requestIdentifier)),
  };
}

/** A request context carrying the caller's request id when a test names one (the request-id tests), else a new one. */
export function requestContextWith(requestIdentifier?: string): RequestContext {
  const context = createRequestContext();
  return requestIdentifier ? { ...context, requestIdentifier } : context;
}

/**
 * The seed rows of one Web API table, as the pack wrote them, without F-030's briefing rows: the records mock these tests start leaves
 * them out of a run (mocks/record-store/briefing-rows.ts), so the rows a test expects are the rows the mock holds.
 */
export function seedRowsOf(entitySet: string): SeedRecord[] {
  return loadRecordsSeed().records.filter((record) => record.mockSeedForm["@srih.entitySet"] === entitySet && !BRIEFING_ROW_ITEM_ID.test(record.itemId));
}

/** One seed row as canonical fields (the connector's own mapping), so a test can copy a seeded record's values. */
export function canonicalFieldsOf(table: TableName, record: SeedRecord): RecordFields {
  return fromRow(table, record.mockSeedForm);
}

/** A seeded external person in a team scope at `general`, which every business persona of that scope may read. */
export function seededExternalPerson(): SeedRecord {
  const found = seedRowsOf("contacts").find((record) => record.mockSeedForm.srih_persontype === "external"
    && record.scope === "network" && record.sensitivity === "general");
  if (!found) throw new Error("The records seed holds no network, general external person.");
  return found;
}

/** A seeded organisation in a team scope at `general`. */
export function seededOrganisation(): SeedRecord {
  const found = seedRowsOf("accounts").find((record) => record.scope === "network" && record.sensitivity === "general");
  if (!found) throw new Error("The records seed holds no network, general organisation.");
  return found;
}

/**
 * The fields of a new external person, copied from a seeded one (names, title, scope, level), with no id and no
 * hub-set column. `responsiblePerson` is the hub user who will be its primary owner.
 */
export function newPersonFieldsLike(record: SeedRecord, responsiblePerson: string): RecordFields {
  const seeded = canonicalFieldsOf("person", record);
  return {
    givenName: seeded.givenName, familyName: seeded.familyName, positionTitle: seeded.positionTitle,
    personType: "external", scope: record.scope, sensitivity: record.sensitivity, responsiblePerson,
  };
}

/** The fields of a primary-owner (or secondary) assignment of a hub user on a stakeholder, starting on a date. */
export function assignmentFields(
  stakeholder: { table: "person" | "organisation"; id: string },
  internalUser: string, assignmentType: "primary-owner" | "secondary", start: string,
): RecordFields {
  return { stakeholder: `${stakeholder.table}:${stakeholder.id}`, internalUser, assignmentType, start };
}

/** Two different seeded hub users, by hub user id: the owners a primary-owner change moves between. */
export function twoHubUsers(): [string, string] {
  const ids = seededUsers().map((user) => user.hubUserId);
  if (ids.length < 2) throw new Error("The identity seed holds fewer than two hub users.");
  return [ids[0], ids[1]];
}

/** A new client-made id, as the register doors make one for each record a change set creates. */
export function newId(): string {
  return randomUUID();
}
