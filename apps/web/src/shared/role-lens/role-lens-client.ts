// The web app's client for the role lens door (contracts/role-lens-bff.openapi.yaml `getRoleLensChoices`). It calls only the
// backend-for-frontend, on the app's own origin, with the user's token and a new request id (F-013 NFR-INT-06). A failure is
// thrown as the records client's `RecordsProblem`, so every screen shows the same words for it.
import { backendDoor, queryText, type BackendDoorOptions } from "../records/backend-door";
import { RecordsProblem } from "../records/records-client";

/** The chosen role of each group, `null` for "Any". Both null is "All contexts". */
export interface RoleLensChoice {
  internalRole: string | null;
  externalRole: string | null;
}

/** One role to offer (contract RoleChoice). */
export interface RoleOption {
  id: string;
  name: string;
  retired: boolean;
}

export interface RoleLensChoices {
  internalRoles: RoleOption[];
  externalRoles: RoleOption[];
}

export interface RoleLensClient {
  /** The roles each group offers; the chosen roles are sent so a chosen role that is retired stays in its list. */
  getChoices: (chosen: RoleLensChoice) => Promise<RoleLensChoices>;
}

const CHOICES_PATH = "/api/v1/role-lens/choices";

const isRoleList = (value: unknown): value is RoleOption[] =>
  Array.isArray(value) && value.every((role) => typeof role === "object" && role !== null && typeof (role as RoleOption).id === "string" && typeof (role as RoleOption).name === "string");

export function createRoleLensClient(options: BackendDoorOptions): RoleLensClient {
  const send = backendDoor("", options);
  return {
    async getChoices(chosen) {
      const query = queryText({ internalRole: chosen.internalRole ?? undefined, externalRole: chosen.externalRole ?? undefined });
      const reply = (await send(`${CHOICES_PATH}${query}`, { method: "GET" })) as Partial<RoleLensChoices> | undefined;
      // A reply that is not the two lists is a failure: nothing is shown as loaded.
      if (!reply || !isRoleList(reply.internalRoles) || !isRoleList(reply.externalRoles)) throw new RecordsProblem("unavailable");
      return { internalRoles: reply.internalRoles, externalRoles: reply.externalRoles };
    },
  };
}

/** The query values a list door takes for a lens: only the groups that have a role chosen. */
export function lensQueryOf(choice: RoleLensChoice): Record<string, string> {
  return {
    ...(choice.internalRole === null ? {} : { internalRole: choice.internalRole }),
    ...(choice.externalRole === null ? {} : { externalRole: choice.externalRole }),
  };
}

/** True when a role is chosen in either group. */
export const lensIsSet = (choice: RoleLensChoice): boolean => choice.internalRole !== null || choice.externalRole !== null;

/** True for a failure the lens shows as "the hub is busy" (W-10): 503, 429 or no answer. */
export const isBusyProblem = (error: unknown): boolean =>
  error instanceof RecordsProblem && (error.kind === "unavailable" || error.kind === "throttled" || error.kind === "no_answer");
