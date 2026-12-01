// Structural validator for the JSON-schema subset the F-043 contracts use (OpenAPI 3.1 and JSON schema files).
// It refuses undeclared properties wherever a schema says additionalProperties: false.
type Schema = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Follows a `#/a/b` pointer inside the schema document. */
export function resolveRef(root: Schema, ref: string): Schema {
  let node: unknown = root;
  for (const part of ref.replace(/^#\//, "").split("/")) {
    node = isObject(node) ? node[part] : undefined;
  }
  if (!isObject(node)) throw new Error(`Unresolved schema reference ${ref}`);
  return node;
}

function typeErrors(schema: Schema, value: unknown, path: string): string[] {
  const type = schema.type;
  if (type === undefined) return [];
  const actual = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
  const matches = type === "integer" ? Number.isInteger(value)
    : type === "number" ? typeof value === "number"
      : type === actual;
  return matches ? [] : [`${path}: expected ${String(type)}`];
}

function stringErrors(schema: Schema, value: string, path: string): string[] {
  const errors: string[] = [];
  if (typeof schema.minLength === "number" && value.length < schema.minLength) errors.push(`${path}: shorter than ${schema.minLength}`);
  if (typeof schema.maxLength === "number" && value.length > schema.maxLength) errors.push(`${path}: longer than ${schema.maxLength}`);
  if (typeof schema.pattern === "string" && !new RegExp(schema.pattern).test(value)) errors.push(`${path}: does not match the pattern`);
  if (schema.format === "uuid" && !UUID.test(value)) errors.push(`${path}: not a uuid`);
  if (schema.format === "date-time" && (!DATE_TIME.test(value) || Number.isNaN(Date.parse(value)))) errors.push(`${path}: not a date-time`);
  return errors;
}

function numberErrors(schema: Schema, value: number, path: string): string[] {
  const errors: string[] = [];
  if (typeof schema.minimum === "number" && value < schema.minimum) errors.push(`${path}: below ${schema.minimum}`);
  if (typeof schema.maximum === "number" && value > schema.maximum) errors.push(`${path}: above ${schema.maximum}`);
  return errors;
}

function arrayErrors(root: Schema, schema: Schema, value: unknown[], path: string): string[] {
  const errors: string[] = [];
  if (typeof schema.minItems === "number" && value.length < schema.minItems) errors.push(`${path}: fewer than ${schema.minItems} items`);
  if (typeof schema.maxItems === "number" && value.length > schema.maxItems) errors.push(`${path}: more than ${schema.maxItems} items`);
  if (isObject(schema.items)) {
    value.forEach((item, index) => errors.push(...validateSchema(root, schema.items as Schema, item, `${path}[${index}]`)));
  }
  return errors;
}

function objectErrors(root: Schema, schema: Schema, value: Record<string, unknown>, path: string): string[] {
  const errors: string[] = [];
  const properties = isObject(schema.properties) ? schema.properties : {};
  const keys = Object.keys(value);
  if (typeof schema.minProperties === "number" && keys.length < schema.minProperties) errors.push(`${path}: fewer than ${schema.minProperties} properties`);
  if (typeof schema.maxProperties === "number" && keys.length > schema.maxProperties) errors.push(`${path}: more than ${schema.maxProperties} properties`);
  for (const required of Array.isArray(schema.required) ? schema.required as string[] : []) {
    if (!(required in value)) errors.push(`${path}: missing ${required}`);
  }
  for (const key of keys) {
    const child = properties[key];
    if (isObject(child)) errors.push(...validateSchema(root, child, value[key], `${path}.${key}`));
    else if (schema.additionalProperties === false) errors.push(`${path}: undeclared property ${key}`);
  }
  return errors;
}

function combinatorErrors(root: Schema, schema: Schema, value: unknown, path: string): string[] {
  const errors: string[] = [];
  for (const part of Array.isArray(schema.allOf) ? schema.allOf as Schema[] : []) errors.push(...validateSchema(root, part, value, path));
  if (Array.isArray(schema.oneOf)) {
    const matching = (schema.oneOf as Schema[]).filter((part) => validateSchema(root, part, value, path).length === 0);
    if (matching.length !== 1) errors.push(`${path}: must match exactly one alternative`);
  }
  if (isObject(schema.not) && validateSchema(root, schema.not, value, path).length === 0) errors.push(`${path}: matches a forbidden schema`);
  if (isObject(schema.if) && validateSchema(root, schema.if, value, path).length === 0 && isObject(schema.then)) {
    errors.push(...validateSchema(root, schema.then, value, path));
  }
  return errors;
}

/** Returns every way `value` fails `schema`; an empty list means it matches. `root` resolves `#/…` references. */
export function validateSchema(root: Schema, schema: Schema, value: unknown, path = "$"): string[] {
  if (typeof schema.$ref === "string") return validateSchema(root, resolveRef(root, schema.$ref), value, path);
  const errors = typeErrors(schema, value, path);
  if (errors.length > 0) return errors;
  if ("const" in schema && schema.const !== value) errors.push(`${path}: must be the fixed value`);
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) errors.push(`${path}: not one of the allowed values`);
  if (typeof value === "string") errors.push(...stringErrors(schema, value, path));
  if (typeof value === "number") errors.push(...numberErrors(schema, value, path));
  if (Array.isArray(value)) errors.push(...arrayErrors(root, schema, value, path));
  if (isObject(value)) errors.push(...objectErrors(root, schema, value, path));
  return [...errors, ...combinatorErrors(root, schema, value, path)];
}
