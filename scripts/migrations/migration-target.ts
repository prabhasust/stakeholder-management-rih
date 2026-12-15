// What a migration step works on (F-034, data-model section 2.4). It sits in its own file so that the migration
// script and the mock target can both name it without importing each other (dependency-cruiser no-circular, T-13).
import type { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import type { CallContext, ServiceCallContext } from "../../connectors/record-store/port";

/** What a step is given: the connector, the hub administrator's context, and (for `check`) the service identity's. */
export interface MigrationTarget {
  connector: RecordStoreConnector;
  admin: CallContext;
  service?: ServiceCallContext;
}
