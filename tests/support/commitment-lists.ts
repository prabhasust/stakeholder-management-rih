// F-021 (TS-19, TS-20, TS-21): what the list, role-filter and board tests share. It reads every page of a list as a seeded
// user and names each row by its case id in the pack, so a test compares ids with the answer key and never with the hub's
// own code (FR-033). Test-only.
import type { CommitmentAnswerKey } from "../../data/synthetic/commitment-answer-key";
import type { StartedSystem } from "../helpers/started-system";
import { commitmentDoors, commitmentKey, commitmentLayout } from "./commitment-doors";

export interface ListedRow { id: string; title: string; status: string; dueDate: string; dueState: string; pinnedGroup: string | null; boardColumn: string | null; owner: { id: string } }
export interface ListedPage { rows: ListedRow[]; pageSize: number; total: number; groupTotals: { overdue: number; dueSoon: number }; complete: boolean; nextCursor?: string }
export interface BoardColumnView { column: string; rows: ListedRow[]; total: number }

type Entry = CommitmentAnswerKey["entries"][number];
type Params = Record<string, string | number | boolean | undefined>;

const caseIds = () => new Map(commitmentLayout().commitments.map((one) => [one.id, one.caseId]));

/** The case id of a row; a row the pack does not name is shown by its id, so a test can say what it did not expect. */
export const caseIdOf = (row: { id: string }): string => caseIds().get(row.id) ?? `unknown:${row.id}`;

/**
 * The rows the commitment plan names. The seeded store also holds the earlier features' commitments, which the key does not
 * list ("a list holds only the named cases"), so a test compares the named rows and counts the others apart.
 */
export const namedRows = <Row extends { id: string }>(rows: readonly Row[]): Row[] => rows.filter((row) => caseIds().has(row.id));
export const otherRows = <Row extends { id: string }>(rows: readonly Row[]): Row[] => rows.filter((row) => !caseIds().has(row.id));

/** Every row of a list, following the cursor; the first page's totals come with it. */
export async function listEverything(system: StartedSystem, token: string, parameters: Params = {}): Promise<{ rows: ListedRow[]; first: ListedPage; pages: number }> {
  let reply = await commitmentDoors.list(system, token, { pageSize: 100, ...parameters });
  if (reply.status !== 200) throw new Error(`The list could not be read: ${reply.status} ${reply.text}`);
  const first = reply.body as unknown as ListedPage;
  const rows = [...first.rows];
  let pages = 1;
  let page = first;
  while (page.nextCursor !== undefined && pages < 30) {
    reply = await commitmentDoors.list(system, token, { pageSize: 100, ...parameters, cursor: page.nextCursor });
    if (reply.status !== 200) throw new Error(`The list's next page could not be read: ${reply.status} ${reply.text}`);
    page = reply.body as unknown as ListedPage;
    rows.push(...page.rows);
    pages += 1;
  }
  return { rows, first, pages };
}

/** The key's lists, each once per user and filter: the key repeats a list under every case that asks for it. */
export function keyedLists(): Array<{ user: string; filter: Record<string, string | undefined>; rows: Array<{ caseId: string; pinnedGroup: string | null }>; total: number }> {
  const seen = new Map<string, ReturnType<typeof keyedLists>[number]>();
  for (const entry of commitmentKey().entries as Entry[]) {
    for (const list of entry.list ?? []) {
      const name = `${entry.seededUser} ${JSON.stringify(list.filter)}`;
      if (!seen.has(name)) seen.set(name, { user: entry.seededUser, filter: list.filter as Record<string, string | undefined>, rows: list.rows, total: list.total });
    }
  }
  return [...seen.values()];
}

/** The parameters a key filter becomes: the key names the board column `column`, the door too. */
export const parametersOf = (filter: Record<string, string | undefined>): Params => ({ ...filter });

/** The pack's offset of a commitment's due date from the key's today (T). */
export const offsetOf = (caseId: string): number => commitmentLayout().commitments.find((one) => one.caseId === caseId)!.dueOffsetDays;
