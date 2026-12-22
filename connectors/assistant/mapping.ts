// The assistant connector's one mapping module (data-model §9 and §11; FR-012, FR-015, CF-03).
// Two things live here and nowhere else:
//   1. how a citation address the assistant returns becomes a hub identity (a record or a document), or `unknown`;
//   2. the data-class map the F-002 filter uses before every send, read from the vendor contract's x-data-class, so
//      a field's class is written in one place only (API-09, plan feedback 2 item 1).
// No semantics mapping specification exists for SYS-009 yet (CF-03 gap, data-model §9); this file follows §9's table.
// F-020 adds a third thing (section 3 below): the capture proposal schema, whose x-data-class gives the class of every field
// of a capture request, and the version in the header of the capture instruction file.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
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

// ----- 3. The capture proposal contract and its instruction file (F-020, CR-F020-02) -----

/** The one schema file the connector and the assistant mock both read for the capture event values (SIM-CON-03). */
export const CAPTURE_CONTRACT_PATH = "specs/020-ai-capture-inbound/contracts/assistant-capture-proposal.schema.json";
/** The instructions given to the agent's capture topic. Version-controlled, and the only copy in the code (NFR-AI-10). */
export const CAPTURE_INSTRUCTIONS_PATH = "connectors/assistant/instructions/capture-proposal.md";
export const CAPTURE_REQUEST_EVENT = "srih.captureProposalRequest";
export const CAPTURE_PROPOSAL_EVENT = "srih.captureProposal";
/** Where the request value sits in the activity, so a field's name here is the name the mock logs for it. */
const REQUEST_VALUE_PREFIX = "activity.value";
/** The event activity's own name field, which the vendor contract does not list (it lists `activity.type`). */
const EVENT_NAME_CLASS = { "activity.name": "general" } as const;
const VERSION_LINE = /^Version:\s*(\d+\.\d+\.\d+)\s*$/;

export interface CaptureContract {
  path: string;
  /** The class of every field of the request value, keyed by its path (`activity.value.from.address`), plus `activity.name`. */
  requestClasses: Readonly<Record<string, string>>;
  /** The schema file as parsed, for the reader's projection. */
  document: Json;
  /** Why `value` is not a `CaptureProposalRequestValue`; empty when it is. */
  validateRequest(value: unknown): string[];
  /** Why `value` is not a `CaptureProposalReplyValue`; empty when it is. */
  validateReply(value: unknown): string[];
}

/** Loads the capture schema file. A scalar with no `x-data-class` stops the load, as for the vendor contract. */
export function loadCaptureContract(path: string = CAPTURE_CONTRACT_PATH): CaptureContract {
  return loadEventContract(path, "CaptureProposalRequestValue", "CaptureProposalReplyValue", "capture proposal");
}

/**
 * Loads a schema file that holds one event's request value and reply value. Every scalar of both must carry an
 * `x-data-class`, or the load stops, so a field never reaches the filter without a class (API-09).
 */
function loadEventContract(path: string, requestDefinition: string, replyDefinition: string, label: string): CaptureContract {
  const document = JSON.parse(readFileSync(path, "utf8")) as Json;
  const definitions = document.$defs as Record<string, Json>;
  const unclassed: string[] = [];
  const requestClasses = { ...classesOfValue(REQUEST_VALUE_PREFIX, definitions[requestDefinition], definitions, unclassed), ...EVENT_NAME_CLASS };
  classesOfValue("reply", definitions[replyDefinition], definitions, unclassed);
  if (unclassed.length > 0) throw new Error(`The ${label} contract has fields with no x-data-class, so the connector does not start: ${unclassed.join(", ")}`);

  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addSchema(document);
  const checker = (definition: string) => (value: unknown): string[] => {
    const validate = ajv.getSchema(`${String(document.$id)}#/$defs/${definition}`);
    if (!validate) throw new Error(`The ${label} contract has no ${definition}`);
    return validate(value) ? [] : (validate.errors ?? []).map((problem) => `${problem.instancePath || "/"} ${problem.message ?? "is invalid"}`);
  };
  return { path, requestClasses, document, validateRequest: checker(requestDefinition), validateReply: checker(replyDefinition) };
}

// ----- 4. The briefing lines contract and its instruction file (F-030, CR-F030-01) -----

/** The schema file for the briefing lines event values: written before any connector code (E12-5). */
export const BRIEFING_CONTRACT_PATH = "specs/019-assistant-connector-and-ai/contracts/assistant-briefing-lines.schema.json";
/** The instructions given to the agent's briefing topic. Version-controlled, and the only copy in the code (NFR-AI-10). */
export const BRIEFING_INSTRUCTIONS_PATH = "connectors/assistant/instructions/briefing-lines.md";
export const BRIEFING_REQUEST_EVENT = "srih.briefingLinesRequest";
export const BRIEFING_REPLY_EVENT = "srih.briefingLines";

/** The same shape as the capture contract: the class of every request field, the file as parsed, and the two checks. */
export type BriefingContract = CaptureContract;

export function loadBriefingContract(path: string = BRIEFING_CONTRACT_PATH): BriefingContract {
  return loadEventContract(path, "BriefingLinesRequestValue", "BriefingLinesReplyValue", "briefing lines");
}

/** The version in the header of the briefing instruction file; a file with no version stops the connector (NFR-AI-10). */
export function loadBriefingInstructionsVersion(path: string = BRIEFING_INSTRUCTIONS_PATH): string {
  return versionOfInstructions(path, "briefing");
}

/** The class of each scalar under `schema`, keyed by path; an array's items are written `[]`. A scalar with no class is listed in `unclassed`. */
function classesOfValue(path: string, schema: Json, definitions: Record<string, Json>, unclassed: string[]): Record<string, string> {
  const field = typeof schema.$ref === "string" ? { ...definitions[schema.$ref.replace("#/$defs/", "")], ...schema } : schema;
  if (field.properties) {
    return Object.assign({}, ...Object.entries(field.properties as Record<string, Json>).map(([name, property]) => classesOfValue(`${path}.${name}`, property, definitions, unclassed)));
  }
  if (field.items) return classesOfValue(`${path}[]`, field.items as Json, definitions, unclassed);
  if (typeof field["x-data-class"] === "string") return { [path]: field["x-data-class"] };
  unclassed.push(path);
  return {};
}

/** The path of every field a request value carries, in the form of `requestClasses`; an empty array or object adds none. */
export function captureFieldPaths(value: unknown, path: string = REQUEST_VALUE_PREFIX): string[] {
  if (Array.isArray(value)) return [...new Set(value.flatMap((item) => captureFieldPaths(item, `${path}[]`)))];
  if (typeof value === "object" && value !== null) return Object.entries(value).flatMap(([name, inner]) => captureFieldPaths(inner, `${path}.${name}`));
  return [path];
}

/** The version in the header of the capture instruction file; a file with no version stops the connector (NFR-AI-10). */
export function loadCaptureInstructionsVersion(path: string = CAPTURE_INSTRUCTIONS_PATH): string {
  return versionOfInstructions(path, "capture");
}

function versionOfInstructions(path: string, topic: string): string {
  const header = readFileSync(path, "utf8").split("\n").slice(0, 10);
  const version = header.map((line) => VERSION_LINE.exec(line)?.[1]).find((found) => found !== undefined);
  if (!version) throw new Error(`The ${topic} instruction file ${path} has no "Version: x.y.z" line in its header, so the connector does not start.`);
  return version;
}
