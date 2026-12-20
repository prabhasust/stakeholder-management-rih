// The one list of named queries of CON-25 (data-model section 4.3; FR-006). A query is a name and declared parameters, and nothing
// else: no free text reaches the database. The connector checks every request against this list before anything is sent, and the
// mock refuses the same requests (contracts/reference-database.openapi.yaml), so the two cannot drift apart unseen.

export const REFERENCE_CONTRACT_PATH = "specs/042-data-warehouse-database-and/contracts/reference-database.openapi.yaml";

/** The cursor's contract pattern (`after`): what the target issued, so a cursor with any other character is not one of its own. */
const CURSOR_PATTERN = /^[A-Za-z0-9_.~-]+$/;
const CURSOR_MAX_LENGTH = 256;

type ParameterKind =
  | { kind: "string"; pattern: RegExp }
  | { kind: "one-of"; values: readonly string[] }
  | { kind: "boolean" };

/** Each query and the kind of every parameter it declares. Adding a query is a change here, in the contract and in the mock. */
export const NAMED_QUERIES = {
  "sites-for-project": { parameters: { projectId: { kind: "string", pattern: /^PRJ-[0-9]{3}$/ } } },
  "projects-by-storyline": { parameters: { storyline: { kind: "one-of", values: ["C", "D"] }, includeRetired: { kind: "boolean" } } },
} as const satisfies Record<string, { parameters: Record<string, ParameterKind> }>;

export type NamedQueryName = keyof typeof NAMED_QUERIES;

export type NamedQueryRequest =
  | { name: "sites-for-project"; parameters: { projectId: string }; after?: string }
  | { name: "projects-by-storyline"; parameters: { storyline: "C" | "D"; includeRetired: boolean }; after?: string };

const REQUEST_KEYS = ["name", "parameters", "after"];

const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isQueryName = (value: unknown): value is NamedQueryName => typeof value === "string" && Object.hasOwn(NAMED_QUERIES, value);

function fitsKind(kind: ParameterKind, value: unknown): boolean {
  if (kind.kind === "boolean") return typeof value === "boolean";
  if (typeof value !== "string") return false;
  return kind.kind === "one-of" ? kind.values.includes(value) : kind.pattern.test(value);
}

/** Whether a cursor is the shape the target issues. Used by the table read as well as the queries. */
export const isCursor = (value: unknown): value is string => typeof value === "string" && value.length >= 1 && value.length <= CURSOR_MAX_LENGTH && CURSOR_PATTERN.test(value);

/** The name of the first field of a request that breaks the list (never its value), or undefined when the request fits. */
export function problemWithQuery(request: unknown): string | undefined {
  if (!isPlainObject(request)) return "(body)";
  const extra = Object.keys(request).find((key) => !REQUEST_KEYS.includes(key));
  if (extra !== undefined) return extra;
  if (!isQueryName(request.name)) return "name";
  if (!isPlainObject(request.parameters)) return "parameters";
  const declared = NAMED_QUERIES[request.name].parameters as Record<string, ParameterKind>;
  const undeclared = Object.keys(request.parameters).find((key) => !Object.hasOwn(declared, key));
  if (undeclared !== undefined) return undeclared;
  for (const [parameter, kind] of Object.entries(declared)) {
    if (!fitsKind(kind, request.parameters[parameter])) return parameter;
  }
  if (request.after !== undefined && !isCursor(request.after)) return "after";
  return undefined;
}

/** The body sent on the wire: the parameters, `queryName` equal to the path name, and the cursor when there is one. */
export function wireBodyOf(request: NamedQueryRequest): Record<string, unknown> {
  return { queryName: request.name, ...request.parameters, ...(request.after === undefined ? {} : { after: request.after }) };
}
