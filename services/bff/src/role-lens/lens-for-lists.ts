// The role lens on F-022's four list doors (listIssues, searchIssues, listPositions, searchPositions; pr feedback 5, ruling 3). It is
// F-015's lens used exactly as F-015 defines it: `internalRole` and `externalRole` on a list's query, or `lens` in a search body, checked
// against the role list (lens-records.ts), then the rows are kept to the records a link the user may open gives the chosen role(s) to,
// before the page is cut. A door's own filters (`stakeholderRole`, `clientRole`) are separate and keep their names.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { AccessRequest } from "../access/access-request";
import type { RoleLensChoice } from "./lens-input";
import { checkedLens, recordsMatchingLens } from "./lens-records";

const LENS_PARAMETERS = ["internalRole", "externalRole"] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The role ids a request sent, lower case, whichever of the two were sent. Empty is "All contexts". */
export type LensSent = Record<string, string>;

/** The lens in a list's query values: the two parameters, taken out of the others. */
export function lensSentOf(values: Readonly<Record<string, string>>): LensSent {
  const sent: LensSent = {};
  for (const name of LENS_PARAMETERS) if (values[name] !== undefined) sent[name] = values[name].toLowerCase();
  return sent;
}

/** The lens in a search body: an object holding at most the two role ids, each a uuid. `field` names what was wrong, never its value. */
export function lensSentOfBody(lens: unknown): { sent: LensSent } | { field: string } {
  if (lens === undefined) return { sent: {} };
  if (lens === null || typeof lens !== "object" || Array.isArray(lens)) return { field: "lens" };
  const sent: LensSent = {};
  for (const [name, value] of Object.entries(lens)) {
    if (!(LENS_PARAMETERS as readonly string[]).includes(name)) return { field: "lens" };
    if (typeof value !== "string" || !UUID.test(value)) return { field: `lens.${name}` };
    sent[name] = value.toLowerCase();
  }
  return { sent };
}

export type LensChecked = { ok: true; lens: RoleLensChoice } | { ok: false; field: string } | { ok: false; failure: ConnectorFailureResult };

/** The lens checked against the role list. `fieldPrefix` is "lens." for a search body, so the refusal names the field as the body sent it. */
export async function checkLens(request: AccessRequest, sent: LensSent, fieldPrefix = ""): Promise<LensChecked> {
  if (Object.keys(sent).length === 0) return { ok: true, lens: { internalRole: null, externalRole: null } };
  const checked = await checkedLens(request, sent);
  if (!checked.ok) return { ok: false, failure: checked.failure };
  return checked.value.ok ? { ok: true, lens: checked.value.lens } : { ok: false, field: `${fieldPrefix}${checked.value.field}` };
}

/** What a cursor is bound to, so a cursor made with one lens is refused with another. Nothing when no role is chosen. */
export const lensBinding = (lens: RoleLensChoice): Record<string, string | null> =>
  (lens.internalRole === null && lens.externalRole === null ? {} : { internalRole: lens.internalRole, externalRole: lens.externalRole });

/**
 * The rows kept to the records that match the lens (F-015 I-LENS-1), and whether every link was read. With no role chosen every row
 * is kept and nothing more is read.
 */
export async function rowsMatchingLens<Row>(
  request: AccessRequest, lens: RoleLensChoice, rows: readonly Row[], idOf: (row: Row) => string,
): Promise<{ ok: true; rows: Row[]; complete: boolean } | { ok: false; failure: ConnectorFailureResult }> {
  if (lens.internalRole === null && lens.externalRole === null) return { ok: true, rows: [...rows], complete: true };
  const match = await recordsMatchingLens(request, lens);
  if (!match.ok) return { ok: false, failure: match.failure };
  const ids = match.value.ids;
  return { ok: true, rows: ids === null ? [...rows] : rows.filter((row) => ids.has(idOf(row).toLowerCase())), complete: match.value.complete };
}
