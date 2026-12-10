// Where the proving pages live (F-013 DEC-F013-02, research R-14; TS-09, TS-31): `/framework/records/{table}` shows a
// proving list and `/framework/records/{table}/{id}` a proving record page. They exist only when the web settings'
// mode is exactly "simulated". In a sandbox or live build, or for a table with no proving page, the address is not a
// proving page and the shell shows its not-found page. A plain decision on the path: nothing is asked of the backend.

export type ProvingRoute =
  | { kind: "list"; table: ProvingListTable }
  | { kind: "record"; table: ProvingRecordTable; id: string }
  /** F-016: the timeline building block shown with a test-only entry kind (tests/e2e/timeline-block.spec.ts). */
  | { kind: "timeline" };

/** The proving lists (research R-16): a large one and a small one. */
export const PROVING_LIST_TABLES = ["issue", "commitment"] as const;
export type ProvingListTable = (typeof PROVING_LIST_TABLES)[number];

/**
 * The tables with a proving record page: issue and organisation (research R-16), commitment (its list opens it), and
 * interaction, the table with fields hidden from users without the column profile, so masking can be shown (TS-19).
 */
export const PROVING_RECORD_TABLES = ["issue", "organisation", "commitment", "interaction"] as const;
export type ProvingRecordTable = (typeof PROVING_RECORD_TABLES)[number];

const PROVING_PREFIX = "/framework/records/";
const TIMELINE_PATH = "/framework/timeline";

function isOneOf<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value);
}

/** The proving page an address names, or undefined when it names none (or the mode is not simulated). */
export function provingRouteOf(path: string, environmentMode: unknown): ProvingRoute | undefined {
  if (environmentMode !== "simulated") return undefined;
  if (path.replace(/\/+$/, "") === TIMELINE_PATH) return { kind: "timeline" };
  if (!path.startsWith(PROVING_PREFIX)) return undefined;
  const parts = path.slice(PROVING_PREFIX.length).replace(/\/+$/, "").split("/");
  if (parts.length === 1 && isOneOf(PROVING_LIST_TABLES, parts[0])) return { kind: "list", table: parts[0] };
  if (parts.length === 2 && isOneOf(PROVING_RECORD_TABLES, parts[0]) && parts[1] !== "") {
    // The id is passed on as it is; the backend checks its form and answers not found for anything else (FR-020).
    const id = safelyDecoded(parts[1]);
    return id === undefined ? undefined : { kind: "record", table: parts[0], id };
  }
  return undefined;
}

// A badly written escape ("%E0%A4") throws in decodeURIComponent; such an address is simply not a proving page.
function safelyDecoded(part: string): string | undefined {
  try {
    return decodeURIComponent(part);
  } catch {
    return undefined;
  }
}

/** The address of a proving list. */
export function provingListPath(table: ProvingListTable): string {
  return `${PROVING_PREFIX}${table}`;
}

/** The address of a proving record page: only the record id is in it (FR-015). */
export function provingRecordPath(table: string, id: string): string {
  return `${PROVING_PREFIX}${table}/${encodeURIComponent(id)}`;
}
