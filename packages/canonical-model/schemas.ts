// Loads the canonical JSON schemas (FR-013, FR-024). The schema files are the data;
// this file only reads them and joins the shared columns a table names in x-includes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { TableName } from "./types";

const SCHEMA_DIRECTORY = join(__dirname, "schemas");

export interface PropertySchema {
  type?: string | string[];
  format?: string;
  enum?: unknown[];
  "x-data-class": string;
  "x-secured"?: boolean;
  "x-data-class-from"?: string[];
  readOnly?: boolean;
  [keyword: string]: unknown;
}

export interface TableSchema {
  $id: string;
  title: string;
  type: "object";
  additionalProperties: false;
  /** The Dataverse table name; read only by the connector mapping and the mock. */
  "x-table": string;
  "x-scope-rule": string;
  /** F-018: the field naming the only user who may see a row of this table; absent for every other table. */
  "x-owner-column"?: string;
  /**
   * F-035 CR-F035-02 A: the fields naming every user a row belongs to; only those users may see it. One column is the
   * `x-owner-column` case widened to a list. Absent for every other table.
   */
  "x-party-columns"?: string[];
  "x-includes": Array<"common" | "responsible">;
  "x-required-on-create": string[];
  properties: Record<string, PropertySchema>;
}

interface CommonSchema {
  "x-common-properties": Record<string, PropertySchema>;
  "x-responsible-properties": Record<string, PropertySchema>;
}

function readJson<T>(fileName: string): T {
  return JSON.parse(readFileSync(join(SCHEMA_DIRECTORY, fileName), "utf8")) as T;
}

/** The schema file name of a table: the table name with `.schema.json`. */
export function loadTableSchema(table: TableName): TableSchema {
  return readJson<TableSchema>(`${table}.schema.json`);
}

/** The table's own properties plus the shared columns it includes. */
export function mergedProperties(schema: TableSchema): Record<string, PropertySchema> {
  const common = readJson<CommonSchema>("common.schema.json");
  return {
    ...(schema["x-includes"].includes("common") ? common["x-common-properties"] : {}),
    ...(schema["x-includes"].includes("responsible") ? common["x-responsible-properties"] : {}),
    ...schema.properties,
  };
}
