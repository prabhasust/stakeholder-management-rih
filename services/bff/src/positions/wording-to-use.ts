// F-022 T036 (FR-018, FR-019, BRU-06; T-WORD-01): the one function that gives "wording to use". It gives the current approved version of an
// approved position and nothing else: never a draft, an in-review or a discarded version, never an earlier approved one, and nothing for
// a retired or never-approved position. It only reads: no AI writes or approves a position (SB-06).
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { STORE_PAGE_SIZE, type RegisterReader } from "../register/register-reads";

type Row = Readonly<Record<string, unknown>>;

export interface WordingToUse { versionId: string; number: number; wording: string; title: string }

/** The wording to use from rows the caller may open, or undefined when there is none. */
export function wordingToUseOf(position: Row, versions: readonly Row[]): WordingToUse | undefined {
  if (position.status !== "approved" || typeof position.currentApprovedVersion !== "string") return undefined;
  const current = versions.find((version) => version.id === position.currentApprovedVersion);
  if (current === undefined || current.status !== "approved" || typeof current.body !== "string") return undefined;
  return { versionId: String(current.id), number: Number(current.versionNumber), wording: current.body, title: String(position.title ?? "") };
}

/** What the caller is told: the wording, none (a position with no approved version), or missing (as for an unknown id, with no title). */
export type WordingAnswer = ({ kind: "found" } & WordingToUse) | { kind: "none" } | { kind: "missing" } | { kind: "failed"; failure: ConnectorFailureResult };

const POSITION_FIELDS = ["title", "status", "currentApprovedVersion"];
const VERSION_FIELDS = ["position", "status", "versionNumber", "body"];

/** Reads as the caller (F-006), so a position outside their scope, clearance or audience is the same "missing" as an unknown id. */
export async function wordingToUse(reader: RegisterReader, positionId: string): Promise<WordingAnswer> {
  const position = await reader.readOne("position", positionId, POSITION_FIELDS);
  if (!position.ok) return { kind: "failed", failure: position.failure };
  if (position.value === undefined) return { kind: "missing" };
  const versions = await reader.listAll("position-version", { where: { position: positionId }, fields: VERSION_FIELDS, pageSize: STORE_PAGE_SIZE }, 1);
  if (!versions.ok) return { kind: "failed", failure: versions.failure };
  const wording = wordingToUseOf(position.value, versions.value.rows);
  return wording === undefined ? { kind: "none" } : { kind: "found", ...wording };
}
