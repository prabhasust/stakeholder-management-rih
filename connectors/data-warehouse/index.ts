// CON-24, the warehouse connector: the factory (contracts/wider-backend-ports.md section 2; connector specification CON-24).
// This is the only place the mode and the catalogue are read. The catalogue record is read again on every check, so a
// person's change to it takes effect on the next call (R-06). Only simulated mode exists for the warehouse.
import { MOCK_RUN_HEADER } from "../shared/https-send";
import { createWiderGuard, type WiderGuardOptions } from "../shared/wider-guard";
import { readTargetRecord, type DroppedFieldLogEntry, type TargetRecord } from "../shared/wider-backend";
import { WarehouseConnector, type WarehouseDiagnostic } from "./data-warehouse-connector";
import { createWarehouseClient, type WarehouseClient } from "./warehouse-client";
import { readWarehouseSettings, WarehouseSettingsError, type WarehouseVariables } from "./settings";

export { WarehouseConnector } from "./data-warehouse-connector";
export type { WarehouseDiagnostic } from "./data-warehouse-connector";
export type { WarehousePort } from "./port";

const SYSTEM_ID = "SYS-016";

export interface WarehouseConnectorOptions {
  /** The CON24_* variables; any other variable is ignored. */
  variables: WarehouseVariables;
  /** The loopback certificate of the warehouse mock. */
  trustedCertificatePem?: string;
  /** The mock's run credential, sent as `x-srih-mock-run`. Simulated mode only. */
  mockRunCredential?: string;
  /**
   * TEST ONLY (T-BLK-03): a catalogue record to use in place of the catalogue's own. No file outside tests/ passes it; passing
   * it when the mode is not simulated is refused.
   */
  catalogueRecordForTest?: TargetRecord;
  onDiagnostic?: (diagnostic: WarehouseDiagnostic) => void;
  onDroppedField?: (entry: DroppedFieldLogEntry) => void;
  /** Test seam: a stand-in for the HTTPS client. */
  client?: WarehouseClient;
  /** Lowered limits and the request limit (DEC-F042-08). A test may only lower them; the default request limit is the simulation one. */
  guard?: WiderGuardOptions;
}

/** Builds the connector for the mode, or throws WarehouseSettingsError naming what is wrong. */
export function createWarehouseConnector(options: WarehouseConnectorOptions): WarehouseConnector {
  const settings = readWarehouseSettings(options.variables);
  if (options.catalogueRecordForTest && settings.mode !== "simulated") throw new WarehouseSettingsError("catalogueRecordForTest is accepted only in simulated mode.");
  const extraHeaders: Record<string, string> = settings.mode === "simulated" && options.mockRunCredential ? { [MOCK_RUN_HEADER]: options.mockRunCredential } : {};
  const client = options.client ?? createWarehouseClient({
    baseUrl: settings.baseUrl,
    attemptTimeoutMilliseconds: settings.attemptTimeoutMilliseconds,
    maxReplyBytes: settings.maxReplyBytes,
    minTlsVersion: settings.minTlsVersion,
    trustedCertificatePem: options.trustedCertificatePem,
    extraHeaders,
  });
  const fixed = options.catalogueRecordForTest;
  return new WarehouseConnector({
    settings, client, guard: createWiderGuard(options.guard),
    targetRecord: () => fixed ?? readTargetRecord(SYSTEM_ID),
    onDiagnostic: options.onDiagnostic, onDroppedField: options.onDroppedField,
  });
}
