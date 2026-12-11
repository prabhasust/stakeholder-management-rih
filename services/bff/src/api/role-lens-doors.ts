// F-015 T016 (FR-001, FR-002, FR-003, FR-017; contracts/role-lens-bff.openapi.yaml): the role lens doors.
//   GET /api/v1/role-lens/choices                           getRoleLensChoices
//   GET /api/v1/register/{kind}/{id}/linked-records         listLinkedRecords   (not built yet: answers 501)
//   GET /api/v1/interactions/{id}/role-suggestions          listRoleSuggestions (not built yet: answers 501)
// getRoleLensChoices checks the query first (before the store is asked anything), then reads the roles and the links as the
// signed-in user through F-006, so a role held only by a link the user may not open is never offered. It changes nothing.
import { createRegisterReader } from "../register/register-reads";
import { readLensInput } from "../role-lens/lens-input";
import { readRoles, roleChoicesOf } from "../role-lens/lens-choices";
import { listLinkedRecordsDoor } from "../role-lens/lens-linked";
import { listRoleSuggestionsDoor } from "../role-lens/role-suggestions";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";

export type RoleLensOperation = "getRoleLensChoices" | "listLinkedRecords" | "listRoleSuggestions";

export interface RoleLensRoute {
  operation: RoleLensOperation;
  /** The path values as sent; each door checks its own against the contract. */
  kind?: string;
  id?: string;
}

const CHOICES_PATH = "/api/v1/role-lens/choices";
const LINKED_RECORDS_PATH = /^\/api\/v1\/register\/([^/]+)\/([^/]+)\/linked-records$/;
const ROLE_SUGGESTIONS_PATH = /^\/api\/v1\/interactions\/([^/]+)\/role-suggestions$/;

/** The lens operation a request is for, or undefined when it is none of them (any other method is not claimed: 404). */
export function roleLensRouteOf(method: string | undefined, path: string): RoleLensRoute | undefined {
  if (method !== "GET") return undefined;
  if (path === CHOICES_PATH) return { operation: "getRoleLensChoices" };
  const linked = LINKED_RECORDS_PATH.exec(path);
  if (linked) return { operation: "listLinkedRecords", kind: linked[1], id: linked[2] };
  const suggestions = ROLE_SUGGESTIONS_PATH.exec(path);
  if (suggestions) return { operation: "listRoleSuggestions", id: suggestions[1] };
  return undefined;
}

/** The query as one value per name, or the name at fault (a name sent twice is refused, as the register's doors do). */
function singleValues(query: URLSearchParams): Record<string, string> | { field: string } {
  const values: Record<string, string> = {};
  for (const name of new Set(query.keys())) {
    if (query.getAll(name).length > 1) return { field: name.slice(0, 60) };
    values[name] = query.get(name)!;
  }
  return values;
}

const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });

/** GET /api/v1/role-lens/choices: the roles each group of the lens offers. */
export async function getRoleLensChoicesDoor(services: RegisterDoorServices, call: Omit<RegisterDoorCall, "route">): Promise<RegisterDoorOutcome> {
  const values = singleValues(call.query);
  if ("field" in values) return refused(values.field);
  // A name that is not a lens parameter is 400 before any store call; an id is checked once the roles are read.
  const unknown = Object.keys(values).find((name) => name !== "internalRole" && name !== "externalRole");
  if (unknown !== undefined) return refused(unknown.slice(0, 60));

  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return { kind: "problem", problem: { kind: "unavailable" } };
  try {
    const roles = await readRoles(reader);
    const input = readLensInput(values, roles);
    if (!input.ok) return refused(input.field);
    return { kind: "ok", body: await roleChoicesOf(reader, roles, input.lens) };
  } catch (error) {
    // A failed settings read is told as the store failure it was, never as a refusal of the user.
    if (error instanceof TimelineReadFailure) return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? error.failure, "many") };
    throw error;
  }
}

const notBuilt: RegisterDoorOutcome = { kind: "not_built" };

/** The doors built so far. The others answer 501 until their tasks. */
export async function serveRoleLensDoor(services: RegisterDoorServices, call: Omit<RegisterDoorCall, "route"> & { route: RoleLensRoute }): Promise<RegisterDoorOutcome> {
  if (call.route.operation === "getRoleLensChoices") return getRoleLensChoicesDoor(services, call);
  if (call.route.operation === "listLinkedRecords") return listLinkedRecordsDoor(services, call as RegisterDoorCall & { route: RoleLensRoute });
  if (call.route.operation === "listRoleSuggestions") return listRoleSuggestionsDoor(services, call as RegisterDoorCall & { route: RoleLensRoute });
  return notBuilt;
}
