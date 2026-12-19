// F-042: how a test builds one of the three wider-backend connectors (CON-24, CON-25, CON-26) over a mock, and gives it a call
// context for a seeded person, the way the backend's gateways will. The test-only approved list `["general"]` and location
// `Australia` are passed here as `catalogueRecordForTest` (T-BLK-03: this file is under tests/, product code never does this).
// Seed rows are read as test INPUT; what a test expects comes from the answer key (P10).
import { randomUUID } from "node:crypto";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import type { CallContext, DroppedFieldLogEntry, ExportRowRules, ExportableRecord, TargetRecord } from "../../connectors/shared/wider-backend";
import { createWarehouseConnector, type WarehouseConnector } from "../../connectors/data-warehouse";
import type { WiderGuardOptions } from "../../connectors/shared/wider-guard";
import type { SeedRecordInput, StartedWarehouseMock, WiderTarget } from "./wider-mock-harness";
import { someSeededPerson } from "./wider-mock-harness";

/** The catalogue record every test connector is given: one approved class and an Australian location. */
export const TEST_CATALOGUE: TargetRecord = { approvedDataClasses: ["general"], processingLocation: "Australia" };

/** The rules the gateway passes for a requester who may read every opinion column and with the usual ring-fence setting. */
export const OPEN_RULES: ExportRowRules = { ringFencedScopes: ["retail-facing"], tablesWithUnreadableOpinion: [] };

/** A call context for a seeded hub user, with a token for this target's audience. */
export function contextFor(target: WiderTarget, options: { person?: string; kind?: "signed-in" | "service"; token?: string | null; requestIdentifier?: string } = {}): CallContext {
  const person = options.person ?? someSeededPerson();
  const token = options.token === null ? undefined : options.token ?? target.identity.tokenFor(person, target.target);
  return {
    identity: { kind: options.kind ?? "signed-in", reference: person },
    ...(token === undefined ? {} : { userToken: token }),
    requestContext: { requestIdentifier: options.requestIdentifier ?? randomUUID() },
  };
}

/** The record a gateway would give the connector for one seed item: its real-interface form, as a stored record. */
export function exportRecordOf(item: SeedRecordInput): ExportableRecord {
  const form = item.realInterfaceForm;
  // A planted item says what the hub record holds (`hubRecord`), which can include a value the interface form never carries.
  const hub = item.mockSeedForm.hubRecord as { fields: Record<string, unknown> } | undefined;
  return {
    table: form.sourceTable,
    record: {
      id: form.sourceRecordId,
      scope: form.scope,
      sensitivity: form.sensitivity,
      ...form.fields,
      ...(hub?.fields ?? {}),
      // The pack item carries the opinion value the hub record holds; the interface form never does.
      ...(item.sentiment ? { sentiment: item.sentiment } : {}),
    },
  };
}

/** What a connector reports while a test runs, so a test can search it for values that must never appear. */
export interface Captured {
  diagnostics: ConnectorDiagnostic[];
  dropped: DroppedFieldLogEntry[];
}

export function warehouseConnectorFor(m: StartedWarehouseMock, options: { catalogue?: TargetRecord; variables?: Record<string, string>; guard?: WiderGuardOptions } = {}): { connector: WarehouseConnector; captured: Captured } {
  const captured: Captured = { diagnostics: [], dropped: [] };
  const connector = createWarehouseConnector({
    guard: options.guard,
    variables: { CON24_MODE: "simulated", CON24_ADDRESS: m.target.url, ...options.variables },
    trustedCertificatePem: m.target.certificatePem,
    mockRunCredential: m.target.runCredential,
    catalogueRecordForTest: options.catalogue ?? TEST_CATALOGUE,
    onDiagnostic: (diagnostic) => captured.diagnostics.push(diagnostic),
    onDroppedField: (entry) => captured.dropped.push(entry),
  });
  return { connector, captured };
}

/** A load input that always lets the send go ahead; `sent` holds what the connector passed to `beforeSend`. */
export function loadInput(records: ExportableRecord[], overrides: { loadId?: string; rules?: ExportRowRules; beforeSend?: (rows: Array<{ sourceTable: string; sourceRecordId: string }>) => Promise<boolean> } = {}) {
  const sent: Array<{ sourceTable: string; sourceRecordId: string }> = [];
  return {
    sent,
    input: {
      loadId: overrides.loadId ?? `LOAD-${randomUUID().slice(0, 8)}`,
      loadTime: "2026-12-01T00:00:00.000Z",
      records,
      rules: overrides.rules ?? OPEN_RULES,
      beforeSend: overrides.beforeSend ?? (async (rows) => { sent.push(...rows); return true; }),
    },
  };
}
