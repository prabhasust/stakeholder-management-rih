// F-042: the connectors and gateways of the three wider backends, built over the started system's mocks and records mock the way
// the started system's own backend wiring will build them (T020, T024, T028). A test asks for a requester by the answer key's
// name (`exec-S`, `net-G`, `own-G`, …) and gets the signed-in user a gateway takes: their token for the target's audience, their
// own record store token and their confirmed groups. Test code only; the catalogue record a test passes is the test-only
// approved list `["general"]` and location `Australia` (T-BLK-03), or none, which reads the real catalogue.
import { readFileSync } from "node:fs";
import { createWarehouseConnector, type WarehouseDiagnostic } from "../../connectors/data-warehouse";
import { createReportingConnector, type ReportingDiagnostic } from "../../connectors/reporting-tool";
import type { DroppedFieldLogEntry, TargetRecord } from "../../connectors/shared/wider-backend";
import type { WiderGuardOptions } from "../../connectors/shared/wider-guard";
import type { SecurityEvent } from "../../packages/security-domain/src/ports/records";
import type { AccessControlledRecordsDependencies } from "../../services/bff/src/access/access-request";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import type { GatewayUser } from "../../services/bff/src/documents/documents-gateway";
import { createReportPushGateway, type PushGatewayLogEntry } from "../../services/bff/src/exports/report-push-gateway";
import { createWarehouseLoadGateway, type LoadGatewayLogEntry } from "../../services/bff/src/exports/warehouse-load-gateway";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { requesterId } from "./export-expectations";
import type { StartedSystem } from "./started-system";
import { TEST_CATALOGUE } from "./wider-backend-harness";

interface SeededEntry { hubUserId: string; groupIds: string[] }
const seededEntries = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededEntry[] }).seededHubUsers;

/** The signed-in user of a requester name, with a token for `target` and their own record store token. */
export function signedInUser(system: StartedSystem, requester: string, target: "warehouse" | "database" | "reporting"): GatewayUser {
  // A requester is named as the answer key names them (`exec-S`), or by a seeded hub user id for a test that needs another person.
  const hubUserId = /^0e5a1000-/.test(requester) ? requester : requesterId(requester);
  const entry = seededEntries.find((candidate) => candidate.hubUserId === hubUserId);
  if (!entry) throw new Error(`The generated pack has no seeded user ${hubUserId}.`);
  const recordsToken = system.backendParts().access.storeTokenFor({ oid: hubUserId, groups: entry.groupIds } as never);
  return { reference: hubUserId, token: system.wider[target].tokenFor(hubUserId), recordsToken, groups: entry.groupIds, confirmedGroups: entry.groupIds };
}

/** F-006's access dependencies over the started system's records mock: its gateway, access log and event sender. */
export function accessDependenciesOf(system: StartedSystem): AccessControlledRecordsDependencies {
  return { ...system.backendParts().access, settingsReader: createAccessSettingsReader(), diagnostics: createAccessDiagnostics(() => undefined) };
}

/** What the harness saw while a test ran: nothing in these holds a value. */
export interface CapturedWider {
  events: SecurityEvent[];
  logs: LoadGatewayLogEntry[];
  diagnostics: WarehouseDiagnostic[];
  dropped: DroppedFieldLogEntry[];
}

export function warehouseLoads(system: StartedSystem, options: { catalogue?: TargetRecord | "real"; variables?: Record<string, string>; guard?: WiderGuardOptions } = {}) {
  const captured: CapturedWider = { events: [], logs: [], diagnostics: [], dropped: [] };
  const mock = system.wider.warehouse;
  const connector = createWarehouseConnector({
    variables: { CON24_MODE: "simulated", CON24_ADDRESS: mock.url, ...options.variables },
    trustedCertificatePem: mock.certificatePem,
    mockRunCredential: mock.runCredential,
    ...(options.catalogue === "real" ? {} : { catalogueRecordForTest: options.catalogue ?? TEST_CATALOGUE }),
    guard: options.guard,
    onDiagnostic: (diagnostic) => captured.diagnostics.push(diagnostic),
    onDroppedField: (entry) => captured.dropped.push(entry),
  });
  const gateway = createWarehouseLoadGateway({
    access: accessDependenciesOf(system), warehouse: connector,
    sendSecurityEvent: (event) => { captured.events.push(event); },
    log: (entry) => captured.logs.push(entry),
  });
  return { connector, gateway, captured, userFor: (requester: string) => signedInUser(system, requester, "warehouse") };
}

/** The push gateway and CON-26 over the system's reporting mock. `audiencesPath` points the gateway at another setting file. */
export function reportPushes(system: StartedSystem, options: { catalogue?: TargetRecord | "real"; audiencesPath?: string; guard?: WiderGuardOptions } = {}) {
  const captured = { events: [] as SecurityEvent[], logs: [] as PushGatewayLogEntry[], diagnostics: [] as ReportingDiagnostic[], dropped: [] as DroppedFieldLogEntry[] };
  const mock = system.wider.reporting;
  const connector = createReportingConnector({
    variables: { CON26_MODE: "simulated", CON26_ADDRESS: mock.url },
    trustedCertificatePem: mock.certificatePem,
    mockRunCredential: mock.runCredential,
    ...(options.catalogue === "real" ? {} : { catalogueRecordForTest: options.catalogue ?? TEST_CATALOGUE }),
    guard: options.guard,
    onDiagnostic: (diagnostic) => captured.diagnostics.push(diagnostic),
    onDroppedField: (entry) => captured.dropped.push(entry),
  });
  const gateway = createReportPushGateway({
    access: accessDependenciesOf(system), reporting: connector, audiencesPath: options.audiencesPath,
    sendSecurityEvent: (event) => { captured.events.push(event); },
    log: (entry) => captured.logs.push(entry),
  });
  return { connector, gateway, captured, userFor: (requester: string) => signedInUser(system, requester, "reporting") };
}
