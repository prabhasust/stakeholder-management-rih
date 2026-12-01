// A small JSON Schema validator for exactly the keyword subset of ADR-004, so no package is added.
// It never quotes the value it checks: a value may be a secret, so messages say what is wrong, not what was given.
import { JsonValue, childPointer, isObject } from "./types";

export type IssueCode = "field-unknown" | "field-missing" | "value-not-allowed";

export interface SchemaIssue {
  code: IssueCode;
  /** JSON pointer to the field. */
  field: string;
  message: string;
  allowed?: string[];
}

export interface ValidateOptions {
  /** A field the caller checks by its own rule (the regions): the schema reports nothing for it, present or missing. */
  skipField: (pointer: string) => boolean;
}

type Schema = { [keyword: string]: unknown };

/** Every keyword the validator understands: ADR-004's subset, `$defs` for local definitions, and the annotations. */
export const SUPPORTED_KEYWORDS = [
  "type", "properties", "required", "additionalProperties", "enum", "const", "pattern",
  "minimum", "maximum", "minLength", "maxLength", "minItems", "maxItems", "maxProperties",
  "propertyNames", "items", "oneOf", "$ref", "$defs",
  "$schema", "$id", "title", "description",
];

const LOCAL_REF = /^#\/\$defs\/([^/]+)$/;

function matchesType(value: JsonValue, type: string): boolean {
  switch (type) {
    case "string": return typeof value === "string";
    case "number": return typeof value === "number";
    case "integer": return typeof value === "number" && Number.isInteger(value);
    case "boolean": return typeof value === "boolean";
    case "object": return isObject(value);
    case "array": return Array.isArray(value);
    default: return false;
  }
}

/** Checks a value against a schema and returns every issue found, never stopping at the first. */
export function validateAgainstSchema(schema: object, value: unknown, options: ValidateOptions): SchemaIssue[] {
  const root = schema as Schema;
  const issues: SchemaIssue[] = [];

  const refuse = (field: string, message: string, allowed?: string[]) => {
    issues.push({ code: "value-not-allowed", field, message, ...(allowed ? { allowed } : {}) });
  };

  const resolve = (ref: string): Schema => {
    const match = LOCAL_REF.exec(ref);
    const target = match && (root.$defs as Schema | undefined)?.[match[1]];
    if (!target) {
      throw new Error(`Unsupported $ref "${ref}": only a local $defs entry is allowed (ADR-004)`);
    }
    return target as Schema;
  };

  const validateObject = (node: Schema, value: { [key: string]: JsonValue }, pointer: string) => {
    const properties = (node.properties ?? {}) as { [key: string]: Schema };
    for (const name of (node.required ?? []) as string[]) {
      if (value[name] === undefined && !options.skipField(childPointer(pointer, name))) {
        issues.push({ code: "field-missing", field: childPointer(pointer, name), message: "A required field is missing." });
      }
    }
    if (typeof node.maxProperties === "number" && Object.keys(value).length > node.maxProperties) {
      refuse(pointer, `Has more than ${node.maxProperties} properties.`);
    }
    for (const [name, child] of Object.entries(value)) {
      const childAt = childPointer(pointer, name);
      if (node.propertyNames && !checkNode(node.propertyNames as Schema, name, childAt)) {
        refuse(childAt, "This field name is not allowed.");
      }
      if (name in properties) {
        visit(properties[name], child, childAt);
      } else if (node.additionalProperties === false) {
        issues.push({ code: "field-unknown", field: childAt, message: "The schema does not define this field." });
      } else if (isObject(node.additionalProperties)) {
        visit(node.additionalProperties as Schema, child, childAt);
      }
    }
  };

  const validateString = (node: Schema, value: string, pointer: string) => {
    if (typeof node.pattern === "string" && !new RegExp(node.pattern).test(value)) {
      refuse(pointer, "The value does not match the allowed pattern.");
    }
    if (typeof node.minLength === "number" && value.length < node.minLength) {
      refuse(pointer, `The value is shorter than ${node.minLength} characters.`);
    }
    if (typeof node.maxLength === "number" && value.length > node.maxLength) {
      refuse(pointer, `The value is longer than ${node.maxLength} characters.`);
    }
  };

  const validateNumber = (node: Schema, value: number, pointer: string) => {
    if (typeof node.minimum === "number" && value < node.minimum) {
      refuse(pointer, `The value is below the minimum of ${node.minimum}.`);
    }
    if (typeof node.maximum === "number" && value > node.maximum) {
      refuse(pointer, `The value is above the maximum of ${node.maximum}.`);
    }
  };

  const validateArray = (node: Schema, value: JsonValue[], pointer: string) => {
    if (typeof node.minItems === "number" && value.length < node.minItems) {
      refuse(pointer, `Needs at least ${node.minItems} items.`);
    }
    if (typeof node.maxItems === "number" && value.length > node.maxItems) {
      refuse(pointer, `Allows at most ${node.maxItems} items.`);
    }
    if (isObject(node.items)) {
      value.forEach((item, index) => visit(node.items as Schema, item, childPointer(pointer, index)));
    }
  };

  const visit = (node: Schema, value: JsonValue, pointer: string) => {
    if (options.skipField(pointer)) {
      return;
    }
    if (typeof node.$ref === "string") {
      visit(resolve(node.$ref), value, pointer);
    }
    if (typeof node.type === "string" && !matchesType(value, node.type)) {
      refuse(pointer, `The value must be of type ${node.type}.`);
      return;
    }
    if ("const" in node && JSON.stringify(node.const) !== JSON.stringify(value)) {
      refuse(pointer, "The value is not the one allowed.", [JSON.stringify(node.const)]);
    }
    if (Array.isArray(node.enum) && !node.enum.some((allowed) => JSON.stringify(allowed) === JSON.stringify(value))) {
      refuse(pointer, "The value is not one of the allowed values.", node.enum.map((allowed) => String(allowed)));
    }
    if (Array.isArray(node.oneOf)) {
      const matching = (node.oneOf as Schema[]).filter((branch) => checkNode(branch, value, pointer)).length;
      if (matching !== 1) {
        refuse(pointer, matching === 0 ? "The value matches none of the allowed forms." : "The value matches more than one of the allowed forms.");
      }
    }
    if (typeof value === "string") validateString(node, value, pointer);
    if (typeof value === "number") validateNumber(node, value, pointer);
    if (Array.isArray(value)) validateArray(node, value, pointer);
    if (isObject(value)) validateObject(node, value, pointer);
  };

  /** True when the value satisfies the node. Used for oneOf branches and propertyNames, which report no detail of their own. */
  const checkNode = (node: Schema, value: JsonValue, pointer: string): boolean => {
    const before = issues.length;
    visit(node, value, pointer);
    const ok = issues.length === before;
    issues.length = before;
    return ok;
  };

  visit(root, value as JsonValue, "");
  return issues;
}

/** Walks every schema node below this one, with its JSON pointer (data, such as enum and required, is not walked). */
function* schemaNodes(node: Schema, pointer: string): Generator<{ node: Schema; pointer: string }> {
  yield { node, pointer };
  for (const group of ["properties", "$defs"]) {
    for (const [name, child] of Object.entries((node[group] ?? {}) as { [key: string]: Schema })) {
      yield* schemaNodes(child, `${pointer}/${group}/${name}`);
    }
  }
  if (isObject(node.items)) yield* schemaNodes(node.items as Schema, `${pointer}/items`);
  if (isObject(node.additionalProperties)) yield* schemaNodes(node.additionalProperties as Schema, `${pointer}/additionalProperties`);
  if (isObject(node.propertyNames)) yield* schemaNodes(node.propertyNames as Schema, `${pointer}/propertyNames`);
  if (Array.isArray(node.oneOf)) {
    for (const [index, branch] of (node.oneOf as Schema[]).entries()) {
      yield* schemaNodes(branch, `${pointer}/oneOf/${index}`);
    }
  }
}

/** Names each keyword outside the ADR-004 subset, as "<pointer>: <keyword>". */
export function findUnsupportedKeywords(schema: object): string[] {
  const found: string[] = [];
  for (const { node, pointer } of schemaNodes(schema as Schema, "")) {
    for (const keyword of Object.keys(node)) {
      if (!SUPPORTED_KEYWORDS.includes(keyword)) {
        found.push(`${pointer}: ${keyword}`);
      }
    }
  }
  return found;
}

/** Names each property schema that has no description, by its pointer. */
export function findUndescribedProperties(schema: object): string[] {
  const found: string[] = [];
  for (const { node, pointer } of schemaNodes(schema as Schema, "")) {
    for (const [name, child] of Object.entries((node.properties ?? {}) as { [key: string]: Schema })) {
      if (typeof child.description !== "string" || child.description === "") {
        found.push(`${pointer}/properties/${name}`);
      }
    }
  }
  return found;
}
