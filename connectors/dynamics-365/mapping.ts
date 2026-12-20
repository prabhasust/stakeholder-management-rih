// The one place CON-19 knows a Dynamics 365 column (data-model §3.1; FR-003, FR-015). A column is passed on only when it is
// listed here and its class is approved; every other column is dropped and named. `$select` is built from this list, so
// the connector never asks for a column it does not map.
import { mapRow, selectOf, type ColumnMapping } from "../shared/dataverse-mapping";
import type { DynamicsAccount, DynamicsContact } from "./port";

export type { ColumnMapping, MappedRow } from "../shared/dataverse-mapping";

export const ACCOUNT_COLUMNS: readonly ColumnMapping[] = [
  { field: "accountId", column: "accountid", dataClass: "general" },
  { field: "organisationName", column: "name", dataClass: "public" },
  { field: "website", column: "websiteurl", dataClass: "public" },
  { field: "city", column: "address1_city", dataClass: "general" },
];

export const CONTACT_COLUMNS: readonly ColumnMapping[] = [
  { field: "contactId", column: "contactid", dataClass: "general" },
  { field: "fullName", column: "fullname", dataClass: "general-personal" },
  { field: "positionTitle", column: "jobtitle", dataClass: "general-personal" },
  { field: "workEmail", column: "emailaddress1", dataClass: "general-personal" },
  { field: "workPhone", column: "telephone1", dataClass: "general-personal" },
  { field: "accountId", column: "_parentcustomerid_value", dataClass: "general" },
];

export const ACCOUNT_SELECT = selectOf(ACCOUNT_COLUMNS);
export const CONTACT_SELECT = selectOf(CONTACT_COLUMNS);

export const mapAccountRow = (row: unknown, approvedDataClasses: readonly string[]) =>
  mapRow<DynamicsAccount>(row, ACCOUNT_COLUMNS, approvedDataClasses);

export const mapContactRow = (row: unknown, approvedDataClasses: readonly string[]) =>
  mapRow<DynamicsContact>(row, CONTACT_COLUMNS, approvedDataClasses);
