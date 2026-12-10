// The reports connector's one mapping module (data-model §3; FR-012, NFR-INT-02, SIM-CON-04).
// Two things live here and nowhere else:
//   1. how a vendor key "<Table>[<column>]" becomes a hub column, and which vendor fields are dropped;
//   2. the data-class map the F-002 filter uses before every send, read from the vendor contract's x-data-class, so
//      a field's class is written in one place only (API-09), as F-005's and F-019's mapping.ts do.
// A reply that does not fit the contract is `bad_data`; the failure names the field and never its value.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";

type Json = Record<string, unknown>;

/** The vendor contract; the connector and the reports mock both read this file (SIM-CON-03). */
export const VENDOR_CONTRACT_PATH = "specs/027-dashboards-and-role-based/contracts/reports-powerbi.openapi.yaml";

/** The eight tables of the dataset, in data-model §3's order. */
export const REPORT_TABLES = [
  "Organisations", "Stakeholders", "Interactions", "InteractionLinks", "InteractionTopics", "Commitments", "Risks", "ArtefactLinks",
] as const;
export type ReportTable = (typeof REPORT_TABLES)[number];

/** One row with the hub's column names. Every value is a string, a number or null (the dataset has no other). */
export type ReportRow = Record<string, string | number | null>;

export type MapOutcome<T> = { status: "ok"; value: T } | { status: "bad_data"; fieldName: string };

/** The only class a reply column may have. The rows of sensitive records are marked by their `dataClass` value instead. */
const RECEIVABLE_COLUMN_CLASS = "general";

export interface ReportsMapping {
  /** The class of every field the connector sends, keyed by the name the data-class filter sees. */
  outgoingDataClasses: Readonly<Record<string, string>>;
  /** The hub's column names of one table, including the four every row has. */
  columnsOf(table: ReportTable): readonly string[];
  /** The rows of an executeQueries reply, each still to be mapped by `mapRow`. */
  mapQueryReply(vendorReply: unknown): MapOutcome<unknown[]>;
  mapRow(table: ReportTable, vendorRow: unknown): MapOutcome<ReportRow>;
  mapReport(vendorReport: unknown): MapOutcome<{ reportId: string; name: string; datasetId: string }>;
  mapRefreshStatus(vendorHistory: unknown): MapOutcome<{ lastRefreshAt: string | null; lastRefreshFailed: boolean }>;
}

interface Column {
  /** The hub's name, the part inside the brackets. */
  name: string;
  dataClass: string;
}

/** Loads the vendor contract file and builds the mapping; refuses a contract with an unclassed field. */
export function loadReportsMapping(path: string = VENDOR_CONTRACT_PATH): ReportsMapping {
  return createReportsMapping(parse(readFileSync(path, "utf8")) as Json);
}

/** Builds the mapping from a parsed contract. Tests pass a changed copy to show what is refused. */
export function createReportsMapping(document: Json): ReportsMapping {
  const unclassed = unclassedFieldsOf(document);
  if (unclassed.length > 0) {
    throw new Error(`The reports contract has fields with no x-data-class, so the connector does not start: ${unclassed.join(", ")}`);
  }
  const components = document.components as Json;
  const columnsByTable = columnsOfEachTable(document, components);

  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addSchema({ $id: "contract", components });
  const rowChecks = new Map(REPORT_TABLES.map((table) => [table, ajv.getSchema(`contract#/components/x-dataset/${table}`)]));
  const checkReport = ajv.getSchema("contract#/components/schemas/Report");
  const checkRefresh = ajv.getSchema("contract#/components/schemas/RefreshHistory");
  const checkQueryReply = ajv.getSchema("contract#/components/schemas/ExecuteQueriesResponse");
  if (!checkReport || !checkRefresh || !checkQueryReply ||[...rowChecks.values()].some((check) => check === undefined)) {
    throw new Error("The reports contract does not describe every table, the report and the refresh history.");
  }

  return {
    outgoingDataClasses: outgoingDataClassesOf(document),
    columnsOf: (table) => [...columnsByTable.get(table)!.values()].map((column) => column.name),

    mapQueryReply(vendorReply) {
      if (!checkQueryReply(vendorReply)) return { status: "bad_data", fieldName: firstProblemField(checkQueryReply.errors, "ExecuteQueriesResponse") };
      return { status: "ok", value: (vendorReply as { results: Array<{ tables: Array<{ rows: unknown[] }> }> }).results[0].tables[0].rows };
    },

    mapRow(table, vendorRow) {
      if (vendorRow === null || typeof vendorRow !== "object" || Array.isArray(vendorRow)) return { status: "bad_data", fieldName: table };
      const columns = columnsByTable.get(table)!;
      for (const key of Object.keys(vendorRow)) {
        // A key the table's schema does not list, or one of a class the hub may not receive, refuses the row.
        if (columns.get(key)?.dataClass !== RECEIVABLE_COLUMN_CLASS) return { status: "bad_data", fieldName: key };
      }
      const check = rowChecks.get(table)!;
      if (!check(vendorRow)) return { status: "bad_data", fieldName: firstProblemField(check.errors, table) };
      const row: ReportRow = {};
      for (const [key, value] of Object.entries(vendorRow)) row[columns.get(key)!.name] = value as string | number | null;
      return { status: "ok", value: row };
    },

    mapReport(vendorReport) {
      if (!checkReport(vendorReport)) return { status: "bad_data", fieldName: firstProblemField(checkReport.errors, "Report") };
      // Every other vendor field (webUrl, embedUrl, reportType and any added later) is dropped here.
      const { id, name, datasetId } = vendorReport as { id: string; name: string; datasetId: string };
      return { status: "ok", value: { reportId: id, name, datasetId } };
    },

    mapRefreshStatus(vendorHistory) {
      if (!checkRefresh(vendorHistory)) return { status: "bad_data", fieldName: firstProblemField(checkRefresh.errors, "RefreshHistory") };
      const [latest] = (vendorHistory as { value: Array<{ status: string; endTime?: string }> }).value;
      // Only a refresh that finished tells the time; Unknown, Disabled and no entry say nothing (reports-port.md).
      if (latest?.status === "Completed") return { status: "ok", value: { lastRefreshAt: latest.endTime ?? null, lastRefreshFailed: false } };
      if (latest?.status === "Failed") return { status: "ok", value: { lastRefreshAt: latest.endTime ?? null, lastRefreshFailed: true } };
      return { status: "ok", value: { lastRefreshAt: null, lastRefreshFailed: false } };
    },
  };
}

// ----- The contract's classes -----

/** Follows a local `$ref` such as `#/components/schemas/Scope`. */
function resolved(document: Json, schema: Json): Json {
  if (typeof schema.$ref !== "string") return schema;
  let node: unknown = document;
  for (const part of schema.$ref.replace(/^#\//, "").split("/")) node = (node as Json)[part];
  return node as Json;
}

/** The class a schema carries itself or through its reference; a `oneOf` has one when all its branches do. */
function classOf(document: Json, schema: Json): string | undefined {
  const field = resolved(document, schema);
  if (typeof field["x-data-class"] === "string") return field["x-data-class"];
  const branches = field.oneOf as Json[] | undefined;
  const classes = (branches ?? []).map((branch) => classOf(document, branch));
  return classes.length > 0 && classes.every((dataClass) => dataClass === classes[0]) ? classes[0] : undefined;
}

/** Names every scalar field, parameter and header with no x-data-class. A field that only groups others is checked inside. */
function unclassedFieldsOf(document: Json): string[] {
  const missing: string[] = [];
  const components = (document.components ?? {}) as Record<string, Record<string, Json>>;

  function checkField(where: string, schema: Json): void {
    const field = resolved(document, schema);
    if (classOf(document, schema) !== undefined) return;
    if (field.properties) return checkProperties(where, field);
    if (field.items) return checkField(`${where}[]`, field.items as Json);
    // A free-form object or array is judged by the table schema that names its keys, not here.
    if (field.type === "object" || field.type === "array") return;
    missing.push(where);
  }

  function checkProperties(where: string, schema: Json): void {
    for (const [name, property] of Object.entries((schema.properties ?? {}) as Record<string, Json>)) checkField(`${where}.${name}`, property);
  }

  for (const [name, schema] of Object.entries(components.schemas ?? {})) {
    if (schema.properties) checkProperties(name, schema);
    else checkField(name, schema);
  }
  for (const [name, table] of Object.entries(components["x-dataset"] ?? {})) {
    if ((table as Json).properties) checkProperties(`x-dataset ${name}`, table as Json);
  }
  for (const parameter of Object.values(components.parameters ?? {})) checkField(`parameter ${String(parameter.name)}`, parameter.schema as Json);
  for (const [name, header] of Object.entries(components.headers ?? {})) checkField(`header ${name}`, header.schema as Json);
  for (const item of Object.values((document.paths ?? {}) as Record<string, Json>)) {
    for (const parameter of parametersOf(document, item)) checkField(`parameter ${String(parameter.name)}`, parameter.schema as Json);
    for (const body of requestBodiesOf(item)) checkProperties("request body", resolved(document, body));
  }
  return missing;
}

/** The parameters of a path item and of each of its operations, references followed. */
function parametersOf(document: Json, pathItem: Json): Json[] {
  const operations = Object.entries(pathItem).filter(([key]) => key !== "parameters").map(([, operation]) => operation as Json);
  return [pathItem, ...operations].flatMap((holder) => ((holder.parameters ?? []) as Json[]).map((parameter) => resolved(document, parameter)));
}

function requestBodiesOf(pathItem: Json): Json[] {
  return Object.entries(pathItem)
    .filter(([key]) => key !== "parameters")
    .map(([, operation]) => (((operation as Json).requestBody as Json | undefined)?.content as Record<string, Json> | undefined)?.["application/json"]?.schema as Json | undefined)
    .filter((schema): schema is Json => schema !== undefined);
}

/** The class of each parameter, header and request-body field of every operation the connector calls. */
function outgoingDataClassesOf(document: Json): Record<string, string> {
  const classes: Record<string, string> = {};
  function addBodyFields(prefix: string, schema: Json): void {
    for (const [name, property] of Object.entries((resolved(document, schema).properties ?? {}) as Record<string, Json>)) {
      const field = resolved(document, property);
      const key = prefix === "" ? name : `${prefix}.${name}`;
      if (field.properties) addBodyFields(key, field);
      else if (field.items && resolved(document, field.items as Json).properties) addBodyFields(`${key}[]`, field.items as Json);
      else classes[key] = String(classOf(document, property));
    }
  }
  for (const item of Object.values((document.paths ?? {}) as Record<string, Json>)) {
    for (const parameter of parametersOf(document, item)) classes[String(parameter.name)] = String(classOf(document, parameter.schema as Json));
    for (const body of requestBodiesOf(item)) addBodyFields("", body);
  }
  return classes;
}

/** For each table, its vendor keys with the hub's column name and the class the contract gives the column. */
function columnsOfEachTable(document: Json, components: Json): Map<ReportTable, Map<string, Column>> {
  const dataset = (components["x-dataset"] ?? {}) as Record<string, Json>;
  return new Map(REPORT_TABLES.map((table) => {
    const properties = ((dataset[table]?.properties ?? {}) as Record<string, Json>);
    const columns = new Map(Object.entries(properties).map(([key, property]) => [
      key, { name: key.slice(table.length + 1, -1), dataClass: String(classOf(document, property)) },
    ]));
    return [table, columns];
  }));
}

/** The name of the field the first problem is about, never its value. */
function firstProblemField(problems: ReadonlyArray<{ instancePath: string; params: Record<string, unknown> }> | null | undefined, fallback: string): string {
  const [first] = problems ?? [];
  if (!first) return fallback;
  const missing = first.params.missingProperty;
  if (typeof missing === "string") return missing;
  return first.instancePath.split("/").at(-1)?.replaceAll("~1", "/").replaceAll("~0", "~") || fallback;
}
