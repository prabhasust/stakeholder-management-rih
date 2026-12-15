// F-020 T052 (FR-016, FR-019, FR-020, FR-021, NFR-INT-03; ADR-F020-04, DEC-F020-06): the second phase of confirm. Confirm saved the
// interaction and left the item `confirming`, holding the outcome of each log row and the commitments the person accepted. This
// finishes what it left, in three steps, each safe to run again:
//   2a make each pending commitment under its fixed id (F-021's rules, run again now; one F-021 refuses is not made)
//   2b record each log row's outcome, and the record it became, through the log writer
//   2c empty the item's `aiProposal`
// It runs straight after a confirm, and again from the web app's session tick for any item that did not finish. A step that
// fails leaves the item as it was, so the next run begins where this one stopped. Nothing here changes what the confirm answered.
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import { applyLogged, checkAndBuildNewCommitment } from "../../api/commitment-write-doors";
import type { RegisterDoorOutcome, RegisterDoorServices } from "../../api/register-door-call";
import { SRIH_AI_COMMITMENT_NAMESPACE, uuidVersion5 } from "../../assistant/document-log-id";
import { isFollowUpHeld, withFollowUpLock } from "../capture-locks";
import type { CaptureRecording } from "../capture-logging";
import { ownItem, ownItems } from "../capture-records";
import { followUpLine, writeCaptureLine } from "./capture-diagnostics";
import { openRowsOf, outcomeSetOf, writeOutcomes, type OpenRow } from "./ai-suggestion-log";
import { MOST_ROWS } from "./proposal-limits";
import { finish, stateOf } from "./proposal-state";
import type { AiProposalState, LogAction, PendingCommitment, RowOutcome } from "./proposal-types";

const OPERATION = "finishCaptureFollowUps";
/** The most items one run finishes, so a run is short; the rest wait for the next. */
const MOST_ITEMS_PER_RUN = 10;
/** How many pages of the user's confirmed items one run looks through for one that is not finished. */
const MOST_PAGES = 5;
const PAGE_SIZE = 100;

type Confirming = Extract<AiProposalState, { state: "confirming" }>;

export interface FollowUpContext extends CaptureRecording {
  services: RegisterDoorServices;
}

/** The contract's FollowUpRun. */
export interface FollowUpRun {
  state: "ran" | "running";
  finished: number;
  stillWaiting: number;
  refused: number;
}

const NOTHING_DONE: FollowUpRun = { state: "running", finished: 0, stillWaiting: 0, refused: 0 };

/** What happened to one item: finished, left waiting for the next run, and how many of its commitments F-021 refused. */
interface ItemResult {
  finished: boolean;
  refused: number;
}

/** The kinds of answer that mean "this commitment may not be made", as against "it could not be tried just now". */
const REFUSAL_KINDS = ["bad_request", "not_allowed", "not_found"];
const isRefusal = (outcome: RegisterDoorOutcome): boolean => outcome.kind === "problem" && REFUSAL_KINDS.includes(outcome.problem.kind);

// ----- 2a: the commitments -----

/** The id of a row the commitment makes: from the commitment's fixed id and the part, so a second run names the same rows. */
const idOfPart = (pending: PendingCommitment) => (part: string): string =>
  part === "commitment" ? pending.commitment : uuidVersion5(SRIH_AI_COMMITMENT_NAMESPACE, `${pending.commitment}:${part}`);

/** A link of the interaction: its id, which a log row may point at, and the person and role it holds. */
interface LinkRow {
  id: string;
  person: string;
  role: string;
}

/** The interaction's links, read as the user. A link with no person is left out; a draft's link with no role has an empty one. */
async function linksOf(context: FollowUpContext, interactionId: string): Promise<LinkRow[] | undefined> {
  const links = await context.reader.listIn("link", "artefact", [interactionId], { fields: ["person", "role"] });
  if (!links.ok) return undefined;
  return links.value.flatMap((link) => (typeof link.person === "string" ? [{ id: link.id, person: link.person, role: String(link.role ?? "") }] : []));
}

/** The commitment already exists, or could not be looked for. */
async function isMade(context: FollowUpContext, id: string): Promise<boolean | undefined> {
  const read = await context.reader.request.store.readRecord("commitment", id, ["status"]);
  if (read.status === "success") return true;
  return read.error.category === "not_found" ? false : undefined;
}

/** `made`, `refused` (F-021's rules now say no) or `waiting` (it could not be tried). */
async function makeCommitment(context: FollowUpContext, confirming: Confirming, pending: PendingCommitment): Promise<"made" | "refused" | "waiting"> {
  const made = await isMade(context, pending.commitment);
  if (made === undefined) return "waiting";
  if (made) return "made";

  const interaction = await context.reader.readOne("interaction", confirming.interactionId, ["scope", "sensitivity"]);
  if (!interaction.ok || interaction.value === undefined) return "waiting";
  const links = await linksOf(context, confirming.interactionId);
  if (links === undefined) return "waiting";
  // The commitment links the same people with the same roles as the interaction (FR-021).
  const people = links.filter((link) => link.role !== "").map(({ person, role }) => ({ person, role }));

  const { title, madeBy, owner, dueDate, status } = pending;
  const body = {
    title, madeBy, owner, dueDate, status, scope: interaction.value.scope, sensitivity: interaction.value.sensitivity,
    sourceInteraction: confirming.interactionId, people,
  };
  const built = await checkAndBuildNewCommitment(context.services, context.reader, { operation: OPERATION, body, idOf: idOfPart(pending), now: context.now });
  if (!("writes" in built)) return isRefusal(built) ? "refused" : "waiting";
  const applied = await applyLogged(context.reader, OPERATION, built.writes);
  return "id" in applied ? "made" : "waiting";
}

// ----- 2b: the log outcomes -----

/** `kind:id` of the record a row became, which the log writer checks was made by this confirm (RS-28b). */
const targetText = (kind: "interaction" | "link" | "commitment", id: string): string => `${kind}:${id}`;

/** The role a role row is about, from its value `{person, role}`. */
function roleOf(row: OpenRow): string | undefined {
  try {
    return (JSON.parse(row.suggestedValue) as { role?: string }).role?.toLowerCase();
  } catch {
    return undefined;
  }
}

/** Which record a row's outcome points at. A row about a person or a role points at that person's link on the interaction. */
function targetOf(row: OpenRow, outcome: RowOutcome, confirming: Confirming, links: readonly LinkRow[]): string | undefined {
  switch (row.field) {
    case "deadlines": {
      const pending = confirming.commitments.find((candidate) => candidate.row === row.id);
      return pending === undefined ? undefined : targetText("commitment", pending.commitment);
    }
    case "people":
    case "roles": {
      const ofPerson = links.filter((link) => link.person.toLowerCase() === outcome.person);
      const link = (row.field === "roles" ? ofPerson.find((candidate) => candidate.role.toLowerCase() === roleOf(row)) : undefined) ?? ofPerson[0];
      return link === undefined ? undefined : targetText("link", link.id);
    }
    default: return targetText("interaction", confirming.interactionId);
  }
}

/** What each open row was decided: the outcome kept at confirm, or `rejected` for a row confirm never showed or F-021 refused. */
function outcomesOfRows(open: readonly OpenRow[], confirming: Confirming, refusedRows: ReadonlySet<string>): RowOutcome[] {
  const kept = new Map(confirming.outcomes.map((outcome) => [outcome.row, outcome]));
  return open.map((row) => {
    const outcome = kept.get(row.id);
    const action: LogAction = refusedRows.has(row.id) || outcome === undefined ? "rejected" : outcome.action;
    return { row: row.id, action, ...(outcome?.person !== undefined && { person: outcome.person }) };
  });
}

/** Records the outcomes of the rows still open, in sets of at most 52. False when a set could not be written. */
async function recordOutcomes(context: FollowUpContext, item: StoredRecord, confirming: Confirming, refusedRows: ReadonlySet<string>): Promise<boolean> {
  const { reader } = context;
  const opened = await openRowsOf(reader, item.id);
  if (!opened.ok) return false;
  const links = await linksOf(context, confirming.interactionId);
  if (links === undefined) return false;
  const open = opened.value;
  const outcomes = outcomesOfRows(open, confirming, refusedRows);
  const rowOf = new Map(open.map((row) => [row.id, row]));
  const set = outcomeSetOf(outcomes, (outcome) => targetOf(rowOf.get(outcome.row)!, outcome, confirming, links));
  for (let from = 0; from < set.length; from += MOST_ROWS) {
    const written = await writeOutcomes(context.services.access, reader.request.caller.requestId, set.slice(from, from + MOST_ROWS));
    if (written === "no_writer" || written.status === "failure") return false;
  }
  return true;
}

// ----- one item, and a run -----

async function finishItem(context: FollowUpContext, item: StoredRecord, confirming: Confirming): Promise<ItemResult> {
  const refusedRows = new Set<string>();
  for (const pending of confirming.commitments) {
    const result = await makeCommitment(context, confirming, pending);
    if (result === "waiting") return { finished: false, refused: refusedRows.size };
    if (result === "refused") refusedRows.add(pending.row);
  }
  if (!await recordOutcomes(context, item, confirming, refusedRows)) return { finished: false, refused: refusedRows.size };
  const emptied = await finish(context, item);
  return { finished: emptied.status === "success", refused: refusedRows.size };
}

/** The user's items that still wait on a second phase, as many as one run finishes. */
async function itemsToFinish(context: FollowUpContext, only?: string): Promise<StoredRecord[] | undefined> {
  const { request } = context.reader;
  if (only !== undefined) {
    const found = await ownItem(request, only, ["aiProposal", "status", "scope", "sensitivity"]);
    return found.status === "success" ? [found.value] : undefined;
  }
  const waiting: StoredRecord[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MOST_PAGES; page += 1) {
    const listed = await ownItems(request, { where: { status: "confirmed" }, fields: ["aiProposal", "scope", "sensitivity"], pageSize: PAGE_SIZE, cursor });
    if (listed.status === "failure") return undefined;
    waiting.push(...listed.value.records.filter((item) => stateOf(item)?.state === "confirming"));
    cursor = listed.value.nextCursor;
    if (cursor === undefined) break;
  }
  return waiting;
}

async function runLocked(context: FollowUpContext, only?: string): Promise<FollowUpRun> {
  const items = await itemsToFinish(context, only);
  if (items === undefined) return { state: "ran", finished: 0, stillWaiting: 0, refused: 0 };
  const waiting = items.flatMap((item) => {
    const state = stateOf(item);
    return state?.state === "confirming" ? [{ item, state }] : [];
  });
  const run: FollowUpRun = { state: "ran", finished: 0, stillWaiting: 0, refused: 0 };
  for (const [position, { item, state }] of waiting.entries()) {
    if (position >= MOST_ITEMS_PER_RUN) {
      run.stillWaiting += 1;
      continue;
    }
    const result = await finishItem(context, item, state);
    run.refused += result.refused;
    if (result.finished) run.finished += 1;
    else run.stillWaiting += 1;
  }
  return run;
}

/**
 * Finishes the second phase for the user's items, or for one item (straight after its confirm). Only one run for a user goes at a
 * time: a run asked for while another is going is answered `running` and does nothing, so a commitment is never made by two runs.
 */
export async function runFollowUps(context: FollowUpContext, only?: string): Promise<FollowUpRun> {
  const user = (await context.reader.user()).hubUserId;
  const run = isFollowUpHeld(user) ? NOTHING_DONE : await withFollowUpLock(user, () => runLocked(context, only));
  // Counts only: a rising `stillWaiting` or `refused` shows an item that does not finish (T069).
  writeCaptureLine(followUpLine(context.reader.request.caller.requestId, run));
  return run;
}
