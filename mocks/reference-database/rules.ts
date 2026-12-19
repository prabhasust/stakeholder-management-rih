// DB-01 and DB-02 of the database mock (mock specification section 4): which rows a person may see, and which requests are
// refused before any row is read.
import { seededUsers } from "../../data/synthetic/seeded-users";
import { userMaySee } from "../../data/synthetic/seed-access";
import type { ReferenceRowValue } from "./store";

export const TABLES = ["projects", "sites"] as const;
/** The two named queries of the contract, and the parameters each declares (DB-02). */
export const QUERY_PARAMETERS: Record<string, readonly string[]> = {
  "sites-for-project": ["queryName", "projectId", "after"],
  "projects-by-storyline": ["queryName", "storyline", "includeRetired", "after"],
};

/** DB-01: the rows the person may see by scope and level. `accessFilterOff` keeps them all (A-09, test only). */
export function rowsPersonMaySee(rows: readonly ReferenceRowValue[], oid: string, accessFilterOff: boolean): ReferenceRowValue[] {
  if (accessFilterOff) return [...rows];
  const user = seededUsers().find((candidate) => candidate.hubUserId === oid);
  return user ? rows.filter((row) => userMaySee(user, row.scope, row.sensitivity)) : [];
}

/** The rows a named query selects, before DB-01. Parameters were checked by `whyQueryRefused`. */
export function rowsOfQuery(rows: readonly ReferenceRowValue[], name: string, body: Record<string, unknown>): ReferenceRowValue[] {
  if (name === "sites-for-project") return rows.filter((row) => row.table === "sites" && row.projectId === body.projectId);
  return rows.filter((row) => row.table === "projects" && row.storyline === body.storyline && (body.includeRetired === true || !row.retired));
}

/**
 * DB-02: why a named-query request is refused, or nothing. The names are the contract's: an unknown name is `unknown_query`,
 * any property it does not declare (free text such as `sql`) is `free_text_refused`. A declared parameter of the wrong kind
 * is left to the contract's schema. Names only: the refused value is never repeated.
 */
export function whyQueryRefused(name: string, body: unknown): { type: string; detail: string } | undefined {
  const declared = QUERY_PARAMETERS[name];
  if (!declared) return { type: "unknown_query", detail: "There is no such named query." };
  if (body === null || typeof body !== "object" || Array.isArray(body)) return { type: "bad_request", detail: "The body must be a JSON object." };
  const extra = Object.keys(body).filter((property) => !declared.includes(property));
  if (extra.length > 0) return { type: "free_text_refused", detail: `The parameter ${extra[0]} is not declared; only declared parameters are accepted.` };
  if ((body as { queryName?: unknown }).queryName !== name) return { type: "bad_request", detail: "queryName must equal the path name." };
  return undefined;
}
