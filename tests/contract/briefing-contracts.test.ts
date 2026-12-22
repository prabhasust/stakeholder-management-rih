// T002 (T-CTR-02; DEC-F030-14, GTE-ARCH-03; FR-018, FR-019, FR-020, FR-026, NFR-INT-06): the new F-030 contract files
// are read and checked before anything is built on them. The OpenAPI file must parse, every $ref must resolve, every
// operation must declare its refusals, every object must refuse undeclared properties and every property must carry
// an `x-data-class`. The port file must name the request and reply fields of data-model.md section 10.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const FEATURE = "specs/030-one-click-briefing-pack";
const OPENAPI_FILE = `${FEATURE}/contracts/briefing-bff.openapi.yaml`;
const PORT_FILE = `${FEATURE}/contracts/assistant-briefing-lines-port.md`;
const DATA_CLASSES = ["general", "general-personal", "sensitive", "restricted"];

type Json = Record<string, unknown>;

function readOpenApi(): Json {
  return parse(readFileSync(OPENAPI_FILE, "utf8")) as Json;
}

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Follows a local `#/...` reference; returns undefined when it does not resolve. */
function resolveRef(document: Json, ref: string): unknown {
  if (!ref.startsWith("#/")) return undefined;
  let current: unknown = document;
  for (const part of ref.slice(2).split("/")) {
    if (!isObject(current)) return undefined;
    current = current[part];
  }
  return current;
}

/** Looks through a `$ref` to the thing it names, so a property is judged by the schema it points at. */
function resolved(document: Json, node: unknown): unknown {
  return isObject(node) && typeof node.$ref === "string" ? resolveRef(document, node.$ref) : node;
}

/** Every `[path, node]` pair in the document, so each check can walk the whole file once. */
function walk(node: unknown, path: string[] = [], found: Array<[string[], unknown]> = []): Array<[string[], unknown]> {
  found.push([path, node]);
  if (Array.isArray(node)) node.forEach((item, index) => walk(item, [...path, String(index)], found));
  else if (isObject(node)) Object.entries(node).forEach(([key, inner]) => walk(inner, [...path, key], found));
  return found;
}

function hasDataClass(node: unknown): boolean {
  return isObject(node) && typeof node["x-data-class"] === "string" && DATA_CLASSES.includes(node["x-data-class"]);
}

/** Every `$ref` that does not resolve, named by where it sits. */
function brokenReferences(document: Json): string[] {
  return walk(document)
    .filter(([, node]) => isObject(node) && typeof node.$ref === "string" && resolveRef(document, node.$ref) === undefined)
    .map(([path, node]) => `${path.join(".")} -> ${(node as Json).$ref as string}`);
}

/** Every property, parameter and header without a valid `x-data-class` (API-09); named by file and property. */
function missingDataClass(document: Json, file: string): string[] {
  const problems: string[] = [];
  for (const [path, node] of walk(document)) {
    const parent = path[path.length - 2];
    const where = `${file}: ${path.join(".")}`;
    const target = resolved(document, node);
    // An object is judged by its own properties, which are checked on their own turn.
    const isObjectWithProperties = isObject(target) && target.type === "object" && isObject(target.properties);
    if (parent === "properties" && !isObjectWithProperties && !hasDataClass(target)) problems.push(where);
    // A parameter or header is written in place or is a `$ref` to a shared one; its schema carries the class.
    if ((parent === "parameters" || parent === "headers") && isObject(target) && !hasDataClass(resolved(document, target.schema))) problems.push(where);
  }
  return problems;
}

/** Every object schema that does not say `additionalProperties: false`. */
function objectsAcceptingExtras(document: Json, file: string): string[] {
  return walk(document)
    .filter(([path, node]) => isObject(node) && node.type === "object" && path[path.length - 1] !== "properties" && node.additionalProperties !== false)
    .map(([path]) => `${file}: ${path.join(".")}`);
}

type Operation = { id: string; method: string; route: string; responses: Json };

function operationsOf(document: Json): Operation[] {
  const found: Operation[] = [];
  for (const [route, item] of Object.entries(document.paths as Record<string, Json>)) {
    for (const [method, operation] of Object.entries(item)) {
      const details = operation as Json;
      found.push({ id: details.operationId as string, method, route, responses: details.responses as Json });
    }
  }
  return found;
}

function propertyNamed(document: Json, schema: string, property: string): Json {
  const schemas = (document.components as Json).schemas as Json;
  return ((schemas[schema] as Json).properties as Json)[property] as Json;
}

describe("T-CTR-02: briefing-bff.openapi.yaml", () => {
  const document = readOpenApi();
  const operations = operationsOf(document);

  it("parses as OpenAPI 3.1 and every $ref resolves", () => {
    expect(document.openapi).toBe("3.1.0");
    expect(brokenReferences(document)).toEqual([]);
  });

  it("declares the six operations", () => {
    expect(operations.map((operation) => operation.id).sort()).toEqual(
      ["actOnAiLine", "exportBriefing", "generateBriefing", "listBriefingIssues", "listBriefingMeetings", "markBriefingReviewed"],
    );
  });

  it("declares 200 and the shared refusals on every operation, and the extra ones each operation can give", () => {
    const extra: Record<string, string[]> = {
      generateBriefing: ["404", "413"],
      actOnAiLine: ["409", "413"],
      markBriefingReviewed: ["409", "413"],
      exportBriefing: ["409", "413"],
      listBriefingMeetings: [],
      listBriefingIssues: [],
    };
    for (const operation of operations) {
      const declared = Object.keys(operation.responses).sort();
      const expected = ["200", "400", "401", "403", "429", "503", ...extra[operation.id]].sort();
      expect(declared, operation.id).toEqual(expected);
    }
  });

  it("gives the 429 answer a Retry-After header of 1 to 60 seconds", () => {
    const throttled = resolveRef(document, "#/components/responses/Throttled") as Json;
    const retryAfter = resolved(document, (throttled.headers as Json)["Retry-After"]) as Json;
    expect((retryAfter.schema as Json).minimum).toBe(1);
    expect((retryAfter.schema as Json).maximum).toBe(60);
    for (const operation of operations) {
      expect(operation.responses["429"], operation.id).toEqual({ $ref: "#/components/responses/Throttled" });
    }
  });

  it("refuses undeclared properties on every object", () => {
    expect(objectsAcceptingExtras(document, OPENAPI_FILE)).toEqual([]);
  });

  it("limits the seal to 61,000 characters and the four bodies to 4,000, 70,000, 70,000 and 100,000", () => {
    const seal = (((document.components as Json).schemas as Json).Seal as Json);
    expect(seal.maxLength).toBe(61000);
    const tooLarge = ((document.components as Json).responses as Json).TooLarge as Json;
    const wording = String(tooLarge.description);
    for (const limit of ["4,000", "70,000", "100,000"]) expect(wording).toContain(limit);
    expect(propertyNamed(document, "AiLineActionRequest", "text").maxLength).toBe(2000);
  });

  it("gives every property, parameter and header an x-data-class from the four classes", () => {
    expect(missingDataClass(document, OPENAPI_FILE)).toEqual([]);
  });

  it("fails, naming file and property, when a property loses its x-data-class", () => {
    const planted = structuredClone(document);
    const schemas = (planted.components as Json).schemas as Json;
    ((schemas.SealOnly as Json).properties as Json).plantedWithoutClass = { type: "string" };
    expect(missingDataClass(planted, OPENAPI_FILE)).toEqual([
      `${OPENAPI_FILE}: components.schemas.SealOnly.properties.plantedWithoutClass`,
    ]);
  });
});

describe("T-CTR-02: assistant-briefing-lines-port.md", () => {
  const text = readFileSync(PORT_FILE, "utf8");
  // data-model.md section 10: the request and reply fields.
  const REQUEST_FIELDS = ["requestIdentifier", "instructionsVersion", "subjectKind", "subjectId", "inviteeIds", "timeFrame", "roleIds", "candidateSources"];
  const REPLY_FIELDS = ["kind", "lines", "lineType", "text", "citations", "droppedActivityCount"];

  it("names every request field of data-model section 10", () => {
    for (const field of REQUEST_FIELDS) expect(text, field).toContain(`\`${field}\``);
  });

  it("names every reply field of data-model section 10", () => {
    for (const field of REPLY_FIELDS) expect(text, field).toContain(field);
  });

  it("names the two vendor events and the operation", () => {
    for (const name of ["srih.briefingLinesRequest", "srih.briefingLines", "proposeBriefingLines"]) expect(text, name).toContain(name);
  });
});
