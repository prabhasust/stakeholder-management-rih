// The extra fields of a store request (FR-016, FR-035; DEC-F007-14; contract schema ListItemFields). F-002's filter
// drops a field of a class SYS-004 may not receive. A kept field travels as one of the file's list item fields, so it
// must also fit ListItemFields: a column name, a plain value (text, a number or true/false), text of at most 255
// characters, at most 20 fields. A field that does not fit is dropped and named here, before any SharePoint call,
// rather than refused by SharePoint after the file is stored (which would leave the file with no label; T097).
import { filterDataClassFields } from "../shared/data-class-filter";
import type { ListItemFields } from "./graph-operations";
import type { StoreRequest } from "./port";

/** The limits of the contract schema ListItemFields (document-store-graph.openapi.yaml). */
const FIELD_NAME = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;
const MAX_FIELD_TEXT = 255;
const MAX_FIELDS = 20;

export interface FilteredExtraFields {
  /** The fields to send as list item fields; empty when there are none. */
  keptFields: ListItemFields;
  /** The names of the fields dropped, for the diagnostic; never their values. */
  omittedFieldNames: string[];
}

/** True when a kept field can be a list item field as it is. */
function fitsListItemField(name: string, value: unknown): value is string | number | boolean {
  if (!FIELD_NAME.test(name)) return false;
  if (typeof value === "string") return value.length <= MAX_FIELD_TEXT;
  return typeof value === "number" || typeof value === "boolean";
}

/** Applies F-002's filter with the classes SYS-004 may receive, then keeps only the fields that fit ListItemFields. */
export function filterExtraFields(
  extraFields: StoreRequest["extraFields"],
  settings: { approvedDataClasses: readonly string[]; processingLocation: "Australia" },
): FilteredExtraFields {
  const values: Record<string, unknown> = {};
  const classes: Record<string, string> = {};
  for (const [name, field] of Object.entries(extraFields ?? {})) {
    values[name] = field?.value;
    classes[name] = field?.dataClass;
  }
  const filtered = filterDataClassFields(values, classes, [...settings.approvedDataClasses], settings.processingLocation);
  const keptFields: ListItemFields = {};
  const omittedFieldNames = [...filtered.omittedFieldNames];
  for (const [name, value] of Object.entries(filtered.value)) {
    if (fitsListItemField(name, value) && Object.keys(keptFields).length < MAX_FIELDS) keptFields[name] = value;
    else omittedFieldNames.push(name);
  }
  return { keptFields, omittedFieldNames };
}
