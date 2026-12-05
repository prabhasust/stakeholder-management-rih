// The assistant connector's one mapping module (data-model §9 and §11; FR-012, FR-015, CF-03).
// Two things live here and nowhere else:
//   1. how a citation address the assistant returns becomes a hub identity (a record or a document), or `unknown`;
//   2. the data-class map the F-002 filter uses before every send, read from the vendor contract's x-data-class, so
//      a field's class is written in one place only (API-09, plan feedback 2 item 1).
// No semantics mapping specification exists for SYS-009 yet (CF-03 gap, data-model §9); this file follows §9's table.
import { TABLE_NAMES, type TableName } from "../../packages/canonical-model/types";
import { loadOpenApiContract, type OpenApiContract } from "../shared/openapi-contract";
import type { AssistantCitation } from "./port";
import type { CitationOrigins } from "./settings";

type Json = Record<string, unknown>;

/** The vendor contract; the connector and the assistant mock both read this file (SIM-CON-03). */
export const VENDOR_CONTRACT_PATH = "specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml";
/** F-005's records slice, read only for its list of entity sets (`x-schema-by-entity-set`). */
const RECORD_STORE_CONTRACT_PATH = "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";

const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STORE_ITEM_PATTERN = /^[A-Za-z0-9!_.-]{1,200}$/;

// ----- 1. Citations -----

/**
 * Maps one citation address to a hub identity (T-MAP-01). Only these three forms are hub sources; anything else,
 * a web page included, is `unknown`, and the BFF then withholds the answer as not approved (SCK-01).
 *   <hubOrigin>/records/<table>/<uuid>                            → record
 *   <recordStoreOrigin>/api/data/v9.2/<srih_ entity set>(<uuid>)  → record   [Confirm the real form]
 *   <documentSiteOrigin>/drives/<driveId>/items/<itemId>          → document [Confirm the real form]
 */
export function mapCitationUrl(url: string, origins: CitationOrigins): AssistantCitation {
  const address = parsedHttpsAddress(url);
  if (!address) return { kind: "unknown" };
  const parts = address.pathname.split("/").slice(1).map(decodeURIComponent);

  if (origins.hubOrigin !== "" && address.origin === origins.hubOrigin) {
    const [first, table, id, ...rest] = parts;
    if (first === "records" && rest.length === 0 && isTable(table) && ID_PATTERN.test(id ?? "")) {
      return { kind: "record", record: { table, id: id.toLowerCase() } };
    }
  }
  if (origins.recordStoreOrigin !== "" && address.origin === origins.recordStoreOrigin) {
    const [api, data, version, row, ...rest] = parts;
    const match = /^(srih_[a-z]+)\(([^)]+)\)$/.exec(row ?? "");
    const table = match ? tableOfEntitySet(match[1]) : undefined;
    if (api === "api" && data === "data" && version === "v9.2" && rest.length === 0 && table && ID_PATTERN.test(match?.[2] ?? "")) {
      return { kind: "record", record: { table, id: (match as RegExpExecArray)[2].toLowerCase() } };
    }
  }
  if (origins.documentSiteOrigin !== "" && address.origin === origins.documentSiteOrigin) {
    const [drives, driveId, items, itemId, ...rest] = parts;
    if (drives === "drives" && items === "items" && rest.length === 0 && STORE_ITEM_PATTERN.test(driveId ?? "") && STORE_ITEM_PATTERN.test(itemId ?? "")) {
      return { kind: "document", document: { driveId, itemId } };
    }
  }
  return { kind: "unknown" };
}

function parsedHttpsAddress(url: string): URL | undefined {
  try {
    const address = new URL(url);
    return address.protocol === "https:" && address.search === "" && address.hash === "" ? address : undefined;
  } catch {
    return undefined;
  }
}

function isTable(name: string | undefined): name is TableName {
  return typeof name === "string" && (TABLE_NAMES as readonly string[]).includes(name);
}

let tablesByEntitySet: Map<string, TableName> | undefined;

/** The canonical table of a hub entity set (`srih_…`), from F-005's contract; other sets are not hub tables here. */
function tableOfEntitySet(entitySet: string): TableName | undefined {
  if (!tablesByEntitySet) {
    const schemas = loadOpenApiContract(RECORD_STORE_CONTRACT_PATH).document.components.schemas;
    const bySet = (schemas.Record["x-schema-by-entity-set"] ?? {}) as Record<string, string>;
    tablesByEntitySet = new Map();
    for (const [set, schemaName] of Object.entries(bySet)) {
      // PositionVersion → position-version, the canonical spelling.
      const table = schemaName.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
      if (set.startsWith("srih_") && isTable(table)) tablesByEntitySet.set(set, table);
    }
  }
  return tablesByEntitySet.get(entitySet);
}

// ----- 2. The vendor contract and its data classes -----

export interface VendorContract {
  contract: OpenApiContract;
  /**
   * The class of every field the connector sends, keyed by the field's name as the filter sees it: a parameter or
   * header by its name (`x-ms-client-request-id`), a body field by its path (`activity.text`).
   */
  outgoingDataClasses: Readonly<Record<string, string>>;
}

/** Loads the vendor contract and builds the outgoing data-class map; refuses a contract with an unclassed field. */
export function loadVendorContract(path: string = VENDOR_CONTRACT_PATH): VendorContract {
  const contract = loadOpenApiContract(path);
  const unclassed = unclassedFieldsOf(contract.document as unknown as Json);
  if (unclassed.length > 0) {
    throw new Error(`The assistant contract has fields with no x-data-class, so the connector does not start: ${unclassed.join(", ")}`);
  }
  return { contract, outgoingDataClasses: outgoingDataClassesOf(contract.document as unknown as Json) };
}

/** Follows a local `$ref` such as `#/components/parameters/ApiVersion`. */
function resolved(document: Json, schema: Json): Json {
  if (typeof schema.$ref !== "string") return schema;
  let node: unknown = document;
  for (const part of schema.$ref.replace(/^#\//, "").split("/")) node = (node as Json)[part];
  return node as Json;
}

/**
 * Names every field with no x-data-class. A field is classed when it carries the keyword itself, or, when it only
 * groups other fields (an object with properties, or an array of them), when every field inside is classed.
 */
function unclassedFieldsOf(document: Json): string[] {
  const missing: string[] = [];
  const components = (document.components ?? {}) as Record<string, Record<string, Json>>;

  function checkField(where: string, schema: Json): void {
    const field = resolved(document, schema);
    if (schema["x-data-class"] !== undefined || field["x-data-class"] !== undefined) return;
    if (field.properties) return checkProperties(where, field);
    if (field.items) return checkField(`${where}[]`, field.items as Json);
    missing.push(where);
  }

  function checkProperties(where: string, schema: Json): void {
    for (const [name, property] of Object.entries((schema.properties ?? {}) as Record<string, Json>)) checkField(`${where}.${name}`, property);
  }

  for (const [name, schema] of Object.entries(components.schemas ?? {})) {
    if (schema.properties) checkProperties(name, schema);
    else checkField(name, schema);
  }
  for (const [name, parameter] of Object.entries(components.parameters ?? {})) checkField(`parameter ${name}`, parameter.schema as Json);
  for (const [name, header] of Object.entries(components.headers ?? {})) checkField(`header ${name}`, header.schema as Json);
  for (const [path, item] of Object.entries((document.paths ?? {}) as Record<string, Json>)) {
    for (const parameter of (item.parameters ?? []) as Json[]) {
      if (!parameter.$ref) checkField(`${path} ${String(parameter.name)}`, parameter.schema as Json);
    }
    for (const body of requestBodiesOf(item)) checkProperties(`${path} body`, body);
  }
  return missing;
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
    for (const [name, property] of Object.entries((schema.properties ?? {}) as Record<string, Json>)) {
      const key = prefix === "" ? name : `${prefix}.${name}`;
      if (property.properties) addBodyFields(key, property);
      else classes[key] = String(property["x-data-class"]);
    }
  }
  for (const item of Object.values((document.paths ?? {}) as Record<string, Json>)) {
    for (const reference of (item.parameters ?? []) as Json[]) {
      const parameter = resolved(document, reference);
      classes[String(parameter.name)] = String((parameter.schema as Json)["x-data-class"]);
    }
    for (const body of requestBodiesOf(item)) addBodyFields("", body);
  }
  return classes;
}
