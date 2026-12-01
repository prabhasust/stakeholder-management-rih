// Structural check of a JSON value against a contract schema for FR-017 and FR-002.
// It reads only the schema keywords our contracts use, and it refuses undeclared properties.
// A hand-written check keeps the build free of a new package (research R9).

type Schema = Record<string, unknown>;

/** Returns one message per problem, each naming the path; an empty list means the value fits. */
export function checkStructure(rootSchema: Schema, value: unknown): string[] {
  const errors: string[] = [];
  check(rootSchema, rootSchema, value, "$", errors);
  return errors;
}

function check(root: Schema, schema: Schema, value: unknown, path: string, errors: string[]): void {
  if (typeof schema.$ref === "string") {
    check(root, resolveRef(root, schema.$ref), value, path, errors);
    return;
  }
  checkType(schema, value, path, errors);
  checkValueRules(schema, value, path, errors);
  if (Array.isArray(value)) checkArray(root, schema, value, path, errors);
  if (isObject(value)) checkObject(root, schema, value, path, errors);
  checkCombinators(root, schema, value, path, errors);
}

function resolveRef(root: Schema, ref: string): Schema {
  let node: unknown = root;
  for (const part of ref.replace(/^#\//, "").split("/")) node = (node as Schema)[part];
  return node as Schema;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function typeName(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number") return Number.isInteger(value) ? "integer" : "number";
  return typeof value;
}

function matchesType(type: string, value: unknown): boolean {
  const actual = typeName(value);
  return actual === type || (type === "number" && actual === "integer");
}

function checkType(schema: Schema, value: unknown, path: string, errors: string[]): void {
  if (schema.type === undefined) return;
  const allowed = Array.isArray(schema.type) ? (schema.type as string[]) : [schema.type as string];
  if (!allowed.some((type) => matchesType(type, value))) {
    errors.push(`${path}: expected ${allowed.join(" or ")}, found ${typeName(value)}`);
  }
}

function checkValueRules(schema: Schema, value: unknown, path: string, errors: string[]): void {
  if ("const" in schema && value !== schema.const) errors.push(`${path}: must be ${JSON.stringify(schema.const)}`);
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) errors.push(`${path}: not one of the allowed values`);
  if (typeof value === "string") {
    if (typeof schema.minLength === "number" && value.length < schema.minLength) errors.push(`${path}: shorter than ${schema.minLength}`);
    if (typeof schema.maxLength === "number" && value.length > schema.maxLength) errors.push(`${path}: longer than ${schema.maxLength}`);
    if (typeof schema.pattern === "string" && !new RegExp(schema.pattern).test(value)) errors.push(`${path}: does not match the pattern`);
    if (schema.format === "date" && !isCalendarDate(value)) errors.push(`${path}: not a calendar date`);
  }
  if (typeof value === "number") {
    if (typeof schema.minimum === "number" && value < schema.minimum) errors.push(`${path}: below ${schema.minimum}`);
    if (typeof schema.maximum === "number" && value > schema.maximum) errors.push(`${path}: above ${schema.maximum}`);
  }
}

function isCalendarDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  return new Date(`${text}T00:00:00Z`).toISOString().startsWith(text);
}

function checkArray(root: Schema, schema: Schema, value: unknown[], path: string, errors: string[]): void {
  if (typeof schema.minItems === "number" && value.length < schema.minItems) errors.push(`${path}: fewer than ${schema.minItems} items`);
  if (typeof schema.maxItems === "number" && value.length > schema.maxItems) errors.push(`${path}: more than ${schema.maxItems} items`);
  if (schema.uniqueItems === true && new Set(value.map((entry) => JSON.stringify(entry))).size !== value.length) {
    errors.push(`${path}: items are not unique`);
  }
  if (isObject(schema.items)) value.forEach((entry, index) => check(root, schema.items as Schema, entry, `${path}[${index}]`, errors));
}

function checkObject(root: Schema, schema: Schema, value: Record<string, unknown>, path: string, errors: string[]): void {
  const properties = (schema.properties ?? {}) as Record<string, Schema>;
  for (const name of (schema.required ?? []) as string[]) {
    if (!(name in value)) errors.push(`${path}.${name}: required property is missing`);
  }
  for (const [name, entry] of Object.entries(value)) {
    if (name in properties) check(root, properties[name], entry, `${path}.${name}`, errors);
    else if (schema.additionalProperties === false) errors.push(`${path}.${name}: undeclared property`);
    else if (isObject(schema.additionalProperties)) check(root, schema.additionalProperties, entry, `${path}.${name}`, errors);
  }
}

function checkCombinators(root: Schema, schema: Schema, value: unknown, path: string, errors: string[]): void {
  for (const part of (schema.allOf ?? []) as Schema[]) check(root, part, value, path, errors);
  if (isObject(schema.if)) {
    const ifMatches = checkStructure(withRoot(root, schema.if), value).length === 0;
    const branch = ifMatches ? schema.then : schema.else;
    if (isObject(branch)) check(root, branch, value, path, errors);
  }
  if (isObject(schema.not) && matches(root, schema.not, value)) errors.push(`${path}: matches a shape that is not allowed`);
  if (Array.isArray(schema.anyOf) && !(schema.anyOf as Schema[]).some((option) => matches(root, option, value))) {
    errors.push(`${path}: must match one of the allowed shapes`);
  }
  if (Array.isArray(schema.oneOf)) {
    const matching = (schema.oneOf as Schema[]).filter((option) => matches(root, option, value));
    if (matching.length !== 1) errors.push(`${path}: must match exactly one of the allowed shapes`);
  }
}

function matches(root: Schema, schema: Schema, value: unknown): boolean {
  const found: string[] = [];
  check(root, schema, value, "$", found);
  return found.length === 0;
}

// An `if` subschema may use $ref, so it is checked with the same root.
function withRoot(root: Schema, subschema: Schema): Schema {
  return { ...subschema, $defs: root.$defs };
}
