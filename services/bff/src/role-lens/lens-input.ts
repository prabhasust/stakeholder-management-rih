// The role lens as a door receives it: two optional role ids, checked against the role list (F-015 FR-001, I-LENS-4).
// Pure: the caller reads the roles from the store as the signed-in user and passes them in.

export interface LensRole {
  id: string;
  /** `client` roles go in "Internal role", `stakeholder` roles in "External role". */
  side: "client" | "stakeholder";
}

/** The chosen roles. null is "Any" for that group. */
export interface RoleLensChoice {
  internalRole: string | null;
  externalRole: string | null;
}

export type LensInputRefusal = "role_side_mismatch" | "not_on_list" | "unknown_parameter" | "role_required";

export type LensInputResult =
  | { ok: true; lens: RoleLensChoice }
  | { ok: false; reason: LensInputRefusal; field: string };

export interface LensInputOptions {
  /** Other query parameters this door takes (paging and the like); any parameter not listed is refused. */
  otherParameters?: readonly string[];
  /** `listLinkedRecords` needs at least one role chosen. */
  requireOne?: boolean;
}

const PARAMETER_SIDE = { internalRole: "client", externalRole: "stakeholder" } as const;

/** Read the two lens parameters from a query, or say which one is wrong. The reply names the parameter, never its value. */
export function readLensInput(
  query: Readonly<Record<string, string | undefined>>,
  roles: readonly LensRole[],
  options: LensInputOptions = {},
): LensInputResult {
  const known = new Set<string>(["internalRole", "externalRole", ...(options.otherParameters ?? [])]);
  const extra = Object.keys(query).find((name) => !known.has(name));
  if (extra !== undefined) return { ok: false, reason: "unknown_parameter", field: extra };

  const lens: RoleLensChoice = { internalRole: null, externalRole: null };
  for (const parameter of ["internalRole", "externalRole"] as const) {
    const id = query[parameter];
    if (id === undefined) continue;
    const role = roles.find((candidate) => candidate.id === id);
    if (role === undefined) return { ok: false, reason: "not_on_list", field: parameter };
    if (role.side !== PARAMETER_SIDE[parameter]) return { ok: false, reason: "role_side_mismatch", field: parameter };
    lens[parameter] = id;
  }

  if (options.requireOne && lens.internalRole === null && lens.externalRole === null) {
    return { ok: false, reason: "role_required", field: "internalRole" };
  }
  return { ok: true, lens };
}
