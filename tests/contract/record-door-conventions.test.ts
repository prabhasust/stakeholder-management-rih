// T001 (TS-22; FR-030, FR-031, SC-010): the record door convention check. It reads every contract the started system
// serves from the backend (scripts/local-system/served-contracts.ts), and F-013's records contract always, finds each
// record door (a path under /api/v1/records, or an operation carrying x-srih-door-kind) and checks it against the
// rules RDC-01 to RDC-12 of contracts/record-door-conventions.md. Each finding names `METHOD path (operationId)` and
// the rule. Spectral is not installed (F-008 OD-4), so this is a Vitest test over the parsed YAML.
import { describe, expect, it } from "vitest";
import { DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { dereference, followRef, loadContractFile, operationsOf, resolveIn, type Json } from "../helpers/openapi-refs";

const RECORDS_CONTRACT = "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml";
// F-014 T001 (TS-01): the register contract is read always too, served or not yet, so its doors are held to the
// conventions from the first task, before any register door is built.
const REGISTER_CONTRACT = "specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml";
// F-016 T001 (TS-01): the interaction contract is read always too, so its doors are held to the conventions before any
// interaction door is built.
const INTERACTION_CONTRACT = "specs/016-interaction-history/contracts/interaction-bff.openapi.yaml";
const F006_FILE = /006-access-model\/contracts\/access-bff\.openapi\.yaml$/;

interface Door {
  file: string;
  document: Json;
  method: string;
  path: string;
  operation: Json;
}

function nameOf(door: Door): string {
  return `${door.method} ${door.path} (${String(door.operation.operationId)})`;
}

// F-023 T001 (TS-01): the risk contract likewise, from the first task.
const RISK_CONTRACT = "specs/023-risk-and-escalation-register/contracts/risk-bff.openapi.yaml";

// F-025 T001 (TS-01): the relationship contract likewise, from the first task.
const RELATIONSHIP_CONTRACT = "specs/025-priority-relationship-status-and/contracts/relationship-bff.openapi.yaml";

// F-021 T001 (TS-01): the commitment contract likewise, from the first task.
const COMMITMENT_CONTRACT = "specs/021-commitments-and-obligations/contracts/commitment-bff.openapi.yaml";

// F-026 T001 (TS-01): the accountability contract likewise, from the first task.
const ACCOUNTABILITY_CONTRACT = "specs/026-accountability-view/contracts/accountability-bff.openapi.yaml";

// F-024 T001 (TS-01): the document contract likewise, from the first task.
const DOCUMENT_CONTRACT = "specs/024-documents-and-correspondence/contracts/document-bff.openapi.yaml";

// F-020 T001 (TS T-CTR-01): the AI capture contract likewise, from the first task.
const AI_CAPTURE_CONTRACT = "specs/020-ai-capture-inbound/contracts/ai-capture-bff.openapi.yaml";

// F-035 T001 (TS-01): the activity contract likewise, from the first task.
const ACTIVITY_CONTRACT = "specs/035-activity-feed-and-light/contracts/activity-bff.openapi.yaml";

// F-022 T001 (T-CTR-01): the issues, positions and message library contract likewise, from the first task.
const ISSUES_POSITIONS_CONTRACT = "specs/022-issues-positions-and-message/contracts/issues-positions-bff.openapi.yaml";

// F-031 T001 (TS-01): the data quality contract likewise, from the first task.
const DATA_QUALITY_CONTRACT = "specs/031-data-quality-stewardship-and/contracts/data-quality-bff.openapi.yaml";

/**
 * The contracts to check: every one the backend serves, and the records, register, interaction, risk, commitment,
 * relationship, accountability, document, AI capture and activity contracts always.
 */
function contractsToCheck(): string[] {
  const served = SERVED_CONTRACTS.filter((contract) => contract.servedBy === "backend").map((contract) => contract.path);
  return [...new Set([
    ...served, RECORDS_CONTRACT, REGISTER_CONTRACT, INTERACTION_CONTRACT, RISK_CONTRACT, COMMITMENT_CONTRACT, RELATIONSHIP_CONTRACT,
    ACCOUNTABILITY_CONTRACT, DOCUMENT_CONTRACT, AI_CAPTURE_CONTRACT, ACTIVITY_CONTRACT, ISSUES_POSITIONS_CONTRACT, DATA_QUALITY_CONTRACT,
  ])];
}

function recordDoorsOf(file: string): Door[] {
  const document = loadContractFile(file);
  return operationsOf(document)
    .filter(({ path, operation }) => path.startsWith("/api/v1/records") || operation["x-srih-door-kind"] !== undefined)
    .map(({ method, path, operation }) => ({ file, document, method, path, operation }));
}

/** The operation's parameters with references followed, each with the raw entry (to see whether it was a reference). */
function parametersOf(door: Door): Array<{ raw: unknown; parameter: Json; landedIn: string }> {
  return ((door.operation.parameters ?? []) as unknown[]).map((raw) => {
    const landing = resolveIn(door.file, raw);
    return { raw, parameter: landing.node as Json, landedIn: landing.file };
  });
}

function requestBodySchemaOf(door: Door): Json | undefined {
  const body = door.operation.requestBody;
  if (body === undefined) return undefined;
  const resolved = dereference(door.file, body) as Json;
  return ((resolved.content as Record<string, Json> | undefined)?.["application/json"]?.schema) as Json | undefined;
}

function responsesOf(door: Door): Array<{ status: string; response: Json; landedIn: string; raw: unknown }> {
  return Object.entries((door.operation.responses ?? {}) as Record<string, unknown>).map(([status, raw]) => {
    const landing = resolveIn(door.file, raw);
    return { status, response: landing.node as Json, landedIn: landing.file, raw };
  });
}

function successSchemaOf(door: Door): Json | undefined {
  const ok = responsesOf(door).find(({ status }) => status.startsWith("2"));
  if (!ok) return undefined;
  const response = dereference(ok.landedIn, ok.response) as Json;
  return ((response.content as Record<string, Json> | undefined)?.["application/json"]?.schema) as Json | undefined;
}

/** A schema states a limit (RDC-03): strings by length, pattern, enum or format; numbers by both bounds; and so on. */
function limitFindings(schema: Json | undefined, where: string): string[] {
  if (schema === undefined) return [`${where} has no schema`];
  if (schema.enum !== undefined || schema.const !== undefined) return [];
  const types = ([] as unknown[]).concat(schema.type ?? []).filter((type) => type !== "null");
  const findings: string[] = [];
  for (const type of types) {
    if (type === "string" && [schema.maxLength, schema.pattern, schema.format].every((limit) => limit === undefined)) findings.push(`${where} (string) states no maxLength, pattern, enum or format`);
    if ((type === "integer" || type === "number") && (schema.minimum === undefined || schema.maximum === undefined)) findings.push(`${where} (${type}) states no minimum and maximum`);
    if (type === "array") {
      if (schema.maxItems === undefined) findings.push(`${where} (array) states no maxItems`);
      findings.push(...limitFindings(schema.items as Json | undefined, `${where}[]`));
    }
    if (type === "object") {
      for (const [name, inner] of Object.entries((schema.properties ?? {}) as Record<string, Json>)) findings.push(...limitFindings(inner, `${where}.${name}`));
      const extra = schema.additionalProperties;
      if (extra !== undefined && extra !== false) {
        if (schema.maxProperties === undefined) findings.push(`${where} (object) states no maxProperties`);
        if (typeof extra === "object") findings.push(...limitFindings(extra as Json, `${where}.*`));
      }
    }
  }
  return findings;
}

/** Every object schema in a request or response refuses undeclared properties (RDC-12); an open map must be bounded. */
function closedObjectFindings(schema: unknown, where: string): string[] {
  if (Array.isArray(schema)) return schema.flatMap((item, index) => closedObjectFindings(item, `${where}[${index}]`));
  if (schema === null || typeof schema !== "object") return [];
  const node = schema as Json;
  const findings: string[] = [];
  const isObject = ([] as unknown[]).concat(node.type ?? []).includes("object") || node.properties !== undefined;
  if (isObject) {
    const extra = node.additionalProperties;
    const isBoundedMap = typeof extra === "object" && extra !== null && node.maxProperties !== undefined;
    if (extra !== false && !isBoundedMap) findings.push(`${where} does not set additionalProperties: false`);
  }
  for (const [key, inner] of Object.entries(node)) {
    if (key === "properties") {
      for (const [name, property] of Object.entries(inner as Record<string, unknown>)) findings.push(...closedObjectFindings(property, `${where}.${name}`));
    } else if (key === "items" || key === "additionalProperties" || key === "oneOf" || key === "anyOf" || key === "allOf") {
      findings.push(...closedObjectFindings(inner, `${where}.${key}`));
    }
  }
  return findings;
}

/** Whether a raw parameter entry is a reference that lands on F-006's named parameter. */
function isReferenceToF006(door: Door, raw: unknown, component: string): boolean {
  const reference = (raw as { $ref?: unknown } | null)?.$ref;
  if (typeof reference !== "string") return false;
  const landing = followRef(door.file, reference);
  return F006_FILE.test(landing.file) && landing.pointer === `/components/${component}`;
}

/** Whether an error response's problem schema is F-006's shared Problem (by reference). */
function usesSharedProblem(landedIn: string, response: Json): boolean {
  const schema = (response.content as Record<string, Json> | undefined)?.["application/problem+json"]?.schema as { $ref?: string } | undefined;
  if (typeof schema?.$ref !== "string") return false;
  const landing = followRef(landedIn, schema.$ref);
  return F006_FILE.test(landing.file) && landing.pointer === "/components/schemas/Problem";
}

/** Each rule as a function from a door to the findings it makes (empty when the door keeps the rule). */
const RULES: Record<string, (door: Door) => string[]> = {
  "RDC-01": (door) => (["read", "write"].includes(String(door.operation["x-srih-door-kind"])) ? [] : ["declares no x-srih-door-kind of read or write"]),

  "RDC-02": (door) => {
    const success = successSchemaOf(door);
    const listsRecords = ((success?.properties as Json | undefined)?.records as Json | undefined)?.type === "array";
    if (!listsRecords) return [];
    const inputs: Record<string, Json> = {};
    for (const { parameter } of parametersOf(door)) inputs[String(parameter.name)] = dereference(door.file, parameter.schema) as Json;
    for (const [name, schema] of Object.entries(((requestBodySchemaOf(door)?.properties ?? {}) as Record<string, Json>))) inputs[name] = schema;
    const findings: string[] = [];
    const cursor = inputs.cursor;
    if (cursor === undefined) findings.push("pages records with no cursor");
    else if (typeof cursor.maxLength !== "number" || cursor.maxLength > 2048) findings.push("cursor maxLength is missing or over 2048");
    const pageSize = inputs.pageSize;
    if (pageSize === undefined) findings.push("pages records with no pageSize");
    else if (typeof pageSize.maximum !== "number" || pageSize.maximum > 100) findings.push("pageSize maximum is missing or over 100");
    return findings;
  },

  "RDC-03": (door) => [
    // A parameter taken from another file (F-033 uses F-013's PageSize and Cursor) has references relative to that file.
    ...parametersOf(door).flatMap(({ parameter, landedIn }) => limitFindings(dereference(landedIn, parameter.schema) as Json | undefined, `parameter ${String(parameter.name)}`)),
    ...(requestBodySchemaOf(door) === undefined ? [] : limitFindings(requestBodySchemaOf(door), "request body")),
  ],

  "RDC-04": (door) => {
    if (door.operation["x-srih-door-kind"] !== "write") return [];
    const found = parametersOf(door).some(({ raw }) => isReferenceToF006(door, raw, "parameters/IdempotencyKey"));
    return found ? [] : ["is a write door without F-006's Idempotency-Key parameter by reference"];
  },

  "RDC-05": (door) => {
    const findings: string[] = [];
    if (!parametersOf(door).some(({ raw }) => isReferenceToF006(door, raw, "parameters/RequestId"))) findings.push("takes no X-Request-Id parameter (F-006 RequestId, by reference)");
    for (const { status, response } of responsesOf(door)) {
      if ((response.headers as Json | undefined)?.["X-Request-Id"] === undefined) findings.push(`response ${status} returns no X-Request-Id header`);
    }
    return findings;
  },

  "RDC-06": (door) =>
    parametersOf(door)
      .filter(({ parameter }) => parameter.name === "filter" || parameter.name === "sort")
      .filter(({ parameter }) => !/RDC-06|record-door-fields|marks (filterable|sortable)/.test(String(parameter.description ?? "")))
      .map(({ parameter }) => `parameter ${String(parameter.name)} does not point to the table's field list (RDC-06)`),

  "RDC-07": (door) =>
    responsesOf(door)
      .filter(({ status }) => /^[45]/.test(status))
      .filter(({ response, landedIn }) => !usesSharedProblem(landedIn, response))
      .map(({ status }) => `response ${status} is not application/problem+json with F-006's Problem`),

  "RDC-08": (door) => {
    const takesId = parametersOf(door).some(({ parameter }) => parameter.in === "path" && parameter.name === "id");
    if (!takesId) return [];
    return responsesOf(door).some(({ status }) => status === "404") ? [] : ["is a single-record door that declares no 404 not_found"];
  },

  "RDC-09": (door) => {
    const declared = responsesOf(door).map(({ status }) => status);
    const findings = ["401", "403", "429", "503"].filter((status) => !declared.includes(status)).map((status) => `declares no ${status}`);
    const throttled = responsesOf(door).find(({ status }) => status === "429");
    if (throttled && (throttled.response.headers as Json | undefined)?.["Retry-After"] === undefined) findings.push("429 has no Retry-After header");
    return findings;
  },

  "RDC-10": (door) => {
    const security = (door.operation.security ?? door.document.security) as Array<Record<string, unknown>> | undefined;
    if (!security?.some((requirement) => "HubUserToken" in requirement)) return ["declares no HubUserToken security"];
    const scheme = followRef(door.file, "#/components/securitySchemes/HubUserToken");
    return F006_FILE.test(scheme.file) ? [] : ["HubUserToken is not F-006's scheme"];
  },

  "RDC-11": (door) => {
    if (door.operation["x-srih-door-kind"] !== "read") return [];
    const success = successSchemaOf(door);
    const returnsRecords = success !== undefined && ((success.properties as Json | undefined)?.records !== undefined || (success.properties as Json | undefined)?.fields !== undefined);
    if (!returnsRecords) return [];
    const probeDoor = door.operation["x-srih-access-probe"];
    if (probeDoor === undefined) return ["returns records but declares no x-srih-access-probe"];
    return (DOORS as readonly unknown[]).includes(probeDoor) ? [] : [`x-srih-access-probe ${String(probeDoor)} is not an F-043 door id`];
  },

  "RDC-12": (door) => {
    const findings = closedObjectFindings(requestBodySchemaOf(door), "request body");
    for (const { status, response, landedIn } of responsesOf(door)) {
      const resolved = dereference(landedIn, response) as Json;
      for (const [mediaType, content] of Object.entries((resolved.content ?? {}) as Record<string, Json>)) {
        findings.push(...closedObjectFindings(content.schema, `response ${status} ${mediaType}`));
      }
    }
    return findings;
  },
};

/** The rules G3 item 1 applies to F-006's scope-change door. */
const SCOPE_CHANGE_RULES = ["RDC-01", "RDC-03", "RDC-04", "RDC-05", "RDC-06", "RDC-07", "RDC-08", "RDC-09", "RDC-10", "RDC-12"];

/**
 * F-016's refuseHardDelete is a write door that writes nothing: it answers 403 to every signed-in user and reads no
 * store (BRU-10), so it takes no Idempotency-Key, has no record to be 404 about and cannot be unavailable. The task
 * that wrote it (F-016 T001) says a DELETE path declares no status but 400 and 403 (plus the shared 401 and 429).
 * These three findings are the only ones set aside, and only for this one operation; every other rule still applies.
 */
const HARD_DELETE_SET_ASIDE = [/^RDC-04 /, /^RDC-08 /, /^RDC-09 declares no 503$/];

function isSetAside(door: Door, ruleId: string, finding: string): boolean {
  if (door.operation.operationId !== "refuseHardDelete") return false;
  return HARD_DELETE_SET_ASIDE.some((pattern) => pattern.test(`${ruleId} ${finding}`));
}

function findingsFor(door: Door, ruleIds: string[] = Object.keys(RULES)): string[] {
  return ruleIds.flatMap((ruleId) =>
    RULES[ruleId](door)
      .filter((finding) => !isSetAside(door, ruleId, finding))
      .map((finding) => `${nameOf(door)}: ${ruleId} ${finding}`),
  );
}

/** The gaps in F-033's approved contract that need a person's change and re-approval at G5 (not edited by the builder). */
const F033_KNOWN_CONTRACT_GAPS: readonly string[] = [
  "GET /api/v1/knowledge-sessions (listKnowledgeSessions): RDC-09 declares no 403",
  "GET /api/v1/knowledge-sessions/{sessionId} (getKnowledgeSession): RDC-09 declares no 403",
  "GET /api/v1/knowledge-sessions/{sessionId}/proposals (listSessionProposals): RDC-09 declares no 403",
  "POST /api/v1/knowledge-sessions/{sessionId}/proposals/{proposalId}/decision (decideSessionProposal): RDC-03 request body.editedValues.* (number) states no minimum and maximum",
  "POST /api/v1/knowledge-sessions/{sessionId}/proposals/{proposalId}/decision (decideSessionProposal): RDC-03 request body.editedValues.* (array) states no maxItems",
  "POST /api/v1/knowledge-sessions/{sessionId}/proposals/{proposalId}/decision (decideSessionProposal): RDC-03 request body.editedValues.*[] has no schema",
  "GET /api/v1/exports/lists (listExportableLists): RDC-09 declares no 403",
];

/**
 * F-039 T001: the approved f039-bff contract declares its own RequestId parameter and Problem response (not F-006's by
 * reference), has no HubUserToken security entry and leaves one list items schema open. Those four rules are the only
 * ones set aside, only for that contract's doors; every other rule still applies to it. A person changes the contract at
 * G5 (implementation-notes.md, "Hand-offs"); the check below fails once a rule no longer occurs, so this list only shrinks.
 */
const F039_CONTRACT_FILE = "specs/039-dynamics-365-power-apps/contracts/f039-bff.openapi.yaml";
const F039_KNOWN_CONTRACT_GAP_RULES = ["RDC-05", "RDC-07", "RDC-10", "RDC-12"];

function f039GapOf(finding: string): boolean {
  return finding.includes("(listDynamics") || finding.includes("(readDynamics") || finding.includes("(callAppAction)")
    ? F039_KNOWN_CONTRACT_GAP_RULES.some((rule) => finding.includes(`: ${rule} `))
    : false;
}

describe("TS-22 record door conventions RDC-01 to RDC-12", () => {
  it("sc_010 the served contracts and the records contract give 0 findings", () => {
    const doors = contractsToCheck().flatMap(recordDoorsOf);
    const found = doors.flatMap((door) => (door.operation.operationId === "changeRecordScopeAndSensitivity" ? findingsFor(door, SCOPE_CHANGE_RULES) : findingsFor(door)));
    // F-039's four known rules (see above): each must still occur on the F-039 contract, then they are set aside.
    const f039Found = found.filter(f039GapOf);
    for (const rule of F039_KNOWN_CONTRACT_GAP_RULES) expect(f039Found.some((finding) => finding.includes(`: ${rule} `)), `${rule} no longer occurs on ${F039_CONTRACT_FILE}: remove it from the list`).toBe(true);
    for (let index = found.length - 1; index >= 0; index -= 1) if (f039GapOf(found[index])) found.splice(index, 1);
    // F-033's approved contract has seven known gaps (implementation-notes.md, "Pending contract changes"). They are
    // listed by name so a new finding still fails, and the list fails when a gap is closed, so it only shrinks.
    expect(F033_KNOWN_CONTRACT_GAPS.filter((gap) => !found.includes(gap)), "a listed gap no longer occurs: remove it").toEqual([]);
    expect(found.filter((finding) => !F033_KNOWN_CONTRACT_GAPS.includes(finding))).toEqual([]);
  });

  it("fr_030 the check finds the three read doors and F-006's scope-change door", () => {
    const names = contractsToCheck().flatMap(recordDoorsOf).map((door) => door.operation.operationId).sort();
    expect(names).toEqual(expect.arrayContaining(["changeRecordScopeAndSensitivity", "getRecord", "listRecords", "searchRecords"]));
  });

  // 19 doors from F-014, F-051's count of records by organisation type (CR-F051-04), and F-034's reorder door (CR-06).
  it("fr_028 the check reads the register contract's 21 doors and finds nothing (F-014 TS-01)", () => {
    const registerDoors = recordDoorsOf(REGISTER_CONTRACT);
    expect(registerDoors).toHaveLength(21);
    expect(registerDoors.flatMap((door) => findingsFor(door))).toEqual([]);
  });

  it("fr_031 F-006's scope-change door is a write door under the conventions (CR-F013-02 part A)", () => {
    const door = recordDoorsOf("specs/006-access-model/contracts/access-bff.openapi.yaml").find((candidate) => candidate.operation.operationId === "changeRecordScopeAndSensitivity");
    expect(door?.operation["x-srih-door-kind"]).toBe("write");
  });

  it("fr_030 the check itself catches a breach and names the door and the rule", () => {
    const broken: Door = {
      file: RECORDS_CONTRACT,
      document: { security: [] },
      method: "GET",
      path: "/api/v1/records/{table}",
      operation: { operationId: "brokenDoor", parameters: [{ name: "q", in: "query", schema: { type: "string" } }], responses: { "200": { description: "ok" } } },
    };
    const findings = findingsFor(broken);
    expect(findings).toEqual(expect.arrayContaining([
      expect.stringMatching(/^GET \/api\/v1\/records\/\{table\} \(brokenDoor\): RDC-01 /),
      expect.stringMatching(/RDC-03 parameter q \(string\) states no maxLength/),
      expect.stringMatching(/RDC-05 takes no X-Request-Id/),
      expect.stringMatching(/RDC-09 declares no 401/),
      expect.stringMatching(/RDC-10 declares no HubUserToken/),
    ]));
  });
});
