// What CON-19 and CON-21 share about turning a Dataverse row into hub fields (F-039 FR-003, FR-013, FR-015): a column is
// passed on only when its connector lists it and its class is approved. Each connector keeps its own list of columns.

export interface ColumnMapping {
  field: string;
  column: string;
  dataClass: "public" | "general" | "general-personal";
}

/** Never passed on, whatever the catalogue lists (FR-013). */
const NEVER_PASSED_ON = ["restricted", "opinion"];

export interface MappedRow<T> {
  /** Nothing when no field is left. */
  item: T | undefined;
  /** Hub field names of mapped columns held back, and column names of columns outside the mapping. */
  omittedFieldNames: string[];
}

export function mapRow<T>(row: unknown, mappings: readonly ColumnMapping[], approvedDataClasses: readonly string[]): MappedRow<T> {
  const values = (typeof row === "object" && row !== null ? row : {}) as Record<string, unknown>;
  const mapped = new Map(mappings.map((mapping) => [mapping.column, mapping]));
  const item: Record<string, unknown> = {};
  const omittedFieldNames: string[] = [];
  for (const column of Object.keys(values)) {
    // The vendor's own annotations (`@odata.etag`) are not fields.
    if (!mapped.has(column) && !column.startsWith("@odata.")) omittedFieldNames.push(column);
  }
  for (const mapping of mappings) {
    const approved = approvedDataClasses.includes(mapping.dataClass) && !NEVER_PASSED_ON.includes(mapping.dataClass);
    if (!approved) omittedFieldNames.push(mapping.field);
    else if (mapping.column in values) item[mapping.field] = values[mapping.column];
  }
  return { item: Object.keys(item).length === 0 ? undefined : item as T, omittedFieldNames };
}

/** The `$select` text for a list of mappings: the connector never asks for a column it does not map. */
export const selectOf = (mappings: readonly ColumnMapping[]): string => mappings.map((mapping) => mapping.column).join(",");
