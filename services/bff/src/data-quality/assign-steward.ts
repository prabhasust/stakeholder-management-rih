// F-031 T040 (FR-002, NFR-005): naming or changing a record's steward is one update of the record's `steward` field, made as the
// signed-in user with the version the form read (If-Match). The change is logged before the store is called (F-006 `withChangeLogged`),
// so a log that cannot be written stops it. The earlier and the new steward are kept by the store's own change history (NFR-DAT-01);
// no data quality door reads that history.
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import { STEWARDED_TABLES, type StewardedType } from "./record-flags";

/** The one write of a steward change: `steward` set on the record's version. */
export function writeSteward(reader: RegisterReader, type: StewardedType, id: string, version: string, steward: string): Promise<ConnectorResult<unknown>> {
  const table = STEWARDED_TABLES[type];
  return withChangeLogged<unknown>(reader.request, {
    operation: "assignSteward", action: "edit", storeTable: storeTableOf(table), id,
    call: () => reader.request.store.updateRecord(table, id, version, { steward }),
  });
}
