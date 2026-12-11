// F-020 T086 (FR-001 to FR-008, FR-018, FR-024, FR-026; contract `requestCaptureProposal`; data-model sections 1.3, 1.4, 5.2
// and 5.3): the work behind POST /api/v1/capture/items/{id}/proposal. In order:
//   1 the user's own item (else 404); an item that is not `new` is `closed`; a stored proposal is read back and checked again
//   2 otherwise one request at a time for the item: the caller who finds one running is told `preparing` at once
//   3 a request is not made for a note, with AI off, with no way to store the rows, for a meeting the user has opted out of
//     or for an original that cannot be read; each of those writes its one AI query entry and nothing else
//   4 else: claim the item, read the original as the user, ask the assistant, check every value, write the entry, write the
//     rows, mark the item stored and answer. A failure of the assistant gives the claim back and `not_available`.
// The reply of an assistant that arrives after the item was confirmed or dismissed is thrown away (FR-008).
import { randomUUID } from "node:crypto";
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../../connectors/shared/result";
import type { CaptureDoorServices } from "../../api/capture-door-call";
import type { RegisterDoorOutcome } from "../../api/register-door-call";
import { problem, problemOfWrite } from "../../api/register-write-doors";
import type { AiOutcome, Level } from "../../assistant/answer-view";
import type { VerifiedClaims } from "../../auth/token-verifier";
import type { ReadResult } from "../../register/visible-organisation";
import { withProposalLock } from "../capture-locks";
import { readItemToChange } from "../item-to-change";
import type { SaveContext } from "../save-to-inbox";
import { writeCaptureEntry } from "./ai-capture-entry";
import { proposalCallLine, proposalEntryLine, writeCaptureLine } from "./capture-diagnostics";
import { newRowsOf, readStoredProposal, writeRows } from "./ai-suggestion-log";
import { checkContextOf, sourcePeopleOf } from "./check-context";
import { checkReply, FIELD_ORDER, type CheckContext } from "./proposal-checks";
import { askForProposal, chooseFields, type FieldChoice } from "./proposal-request";
import { buildProposalSource, type ProposalSourceReply } from "./proposal-source";
import { claim, isRequestRunning, markStored, release, stateOf } from "./proposal-state";
import type { NamedPerson } from "./proposal-types";
import { shownView, storedView, viewWithoutValues, type ProposalView } from "./proposal-view";

const ITEM_FIELDS = ["status", "scope", "sensitivity", "sourceType", "sourceReference", "proposedMatches", "proposedSummaryAndFields", "aiProposal"];
const OPERATION = "requestCaptureProposal";

/** What one call of the door works with. */
export interface ProposalDoorCall {
  services: CaptureDoorServices;
  claims: VerifiedClaims;
  /** This call's request id: the one an entry carries when the assistant was not asked. */
  requestId: string;
  /** The user's reader, mailbox, calendar, event outbox and the time. */
  context: SaveContext;
}

type ReadySource = Extract<ProposalSourceReply, { kind: "ready" }>;
type ChosenFields = Extract<FieldChoice, { kind: "fields" }>;

const reply = (view: ProposalView): RegisterDoorOutcome => ({ kind: "ok", body: view });
const unavailable = problem("unavailable");
const failedReply = (door: ProposalDoorCall, failure: ConnectorFailureResult): RegisterDoorOutcome => problemOfWrite(door.context.reader, failure);

/** Writes the request's one AI query entry. False means the caller answers `log_unavailable` (nothing is stored). */
function writeEntry(door: ProposalDoorCall, item: StoredRecord, outcome: AiOutcome, requestId: string, rows: number): Promise<boolean> {
  // The proposal's request id and this call's correlation id, with the outcome and nothing of the item (T069).
  writeCaptureLine(proposalEntryLine({ requestId, correlationId: door.requestId }, outcome));
  return writeCaptureEntry({ access: door.services.access, securityEvents: door.services.securityEvents, now: door.context.now }, {
    user: door.claims.oid, requestId, outcome, itemId: item.id, scope: String(item.scope), sensitivity: item.sensitivity as Level, rows,
  });
}

/** One entry, then the view with no values that goes with the outcome. */
async function notSent(door: ProposalDoorCall, item: StoredRecord, outcome: AiOutcome, view: Exclude<ProposalView["proposalState"], "shown">): Promise<RegisterDoorOutcome> {
  if (!(await writeEntry(door, item, outcome, door.requestId, 0))) return problem("log_unavailable");
  return reply(viewWithoutValues(view, { user: await door.context.reader.user() }));
}

// ----- a stored proposal -----

/** The view of a stored proposal: read back as the user and checked again, with no call to the assistant. */
async function viewOfStored(door: ProposalDoorCall, item: StoredRecord, stored: { requestId: string; notKnownNames: string[]; namedPeople?: NamedPerson[] }): Promise<RegisterDoorOutcome> {
  const { reader } = door.context;
  const context = await checkContextOf(reader, door.context.userAddress, item);
  if (context.kind === "unavailable") return unavailable;
  if (context.kind === "failed") return failedReply(door, context.failure);
  // PC-08: with AI off, or every field Off, no value is shown at the next view.
  if (context.kind === "switched_off") return reply(viewWithoutValues("switched_off", { user: await reader.user() }));
  const view = await storedView(context.check, item.id, stored);
  return view.ok ? reply(view.value) : failedReply(door, view.failure);
}

// ----- recovery of a request cut short (data-model 5.3) -----

/**
 * A `requested` state that is old. When its rows were written the item is marked stored and nothing is asked; with no rows
 * the request starts again under a new identifier (returns undefined).
 */
async function recoverStale(door: ProposalDoorCall, item: StoredRecord, requestId: string): Promise<RegisterDoorOutcome | undefined> {
  const { reader } = door.context;
  const user = await reader.user();
  // Only whether rows exist is wanted here, so every field counts as on.
  const anything: CheckContext = { reader, user, internalSourcePeople: new Set(), fieldsOn: new Set(FIELD_ORDER) };
  const rows = await readStoredProposal(anything, item.id, requestId);
  if (!rows.ok) return failedReply(door, rows.failure);
  if (rows.value.rowCount === 0) return undefined;
  const marked = await markStored(door.context, item, item.version, { requestId, rowCount: rows.value.rowCount, notKnownNames: [], namedPeople: [] });
  if (marked.status === "failure") return failedReply(door, marked);
  return viewOfStored(door, item, { requestId, notKnownNames: [] });
}

// ----- a new request -----

/** The item as it is now, for its version and to see whether it was closed meanwhile. */
const readAgain = (door: ProposalDoorCall, itemId: string) => readItemToChange(door.context.reader, OPERATION, itemId, ["status", "aiProposal"]);

/** The steps once the original is read: claim, ask, check, write the entry, write the rows, mark stored, answer. */
async function requestProposal(door: ProposalDoorCall, item: StoredRecord, source: ReadySource, choice: ChosenFields): Promise<RegisterDoorOutcome> {
  const { reader } = door.context;
  const user = await reader.user();
  const people = await sourcePeopleOf(reader, door.context.userAddress, item);
  if (!people.ok) return failedReply(door, people.failure);

  const requestId = randomUUID();
  const claimed = await claim(door.context, item, requestId);
  if (claimed.status === "failure") {
    // Someone changed the item since it was read (a confirm, a dismiss): look again rather than guess.
    if (claimed.error.category !== "conflict") return failedReply(door, claimed);
    const again = await readAgain(door, item.id);
    if ("refusal" in again) return again.refusal;
    return reply(viewWithoutValues(again.item.status === "new" ? "preparing" : "closed", { user }));
  }

  const asked = await askForProposal(door.services.ai!.assistant, door.claims, requestId, source.fields, choice.asked);
  const latest = await readAgain(door, item.id);
  if ("refusal" in latest) return latest.refusal;
  const version = latest.item.version;
  if (latest.item.status !== "new") {
    // Nothing is stored for an item that is closed. The one entry says the reply was thrown away.
    return (await writeEntry(door, item, "discarded_item_closed", requestId, 0)) ? reply(viewWithoutValues("closed", { user })) : problem("log_unavailable");
  }
  if (asked.kind === "failed") {
    await release(door.context, item, version);
    if (!(await writeEntry(door, item, asked.outcome, requestId, 0))) return problem("log_unavailable");
    return reply(viewWithoutValues("not_available", { user }));
  }

  const check: CheckContext = { reader, user, internalSourcePeople: people.value.internal, fieldsOn: choice.suggest };
  // No proposal for this source is a stored proposal with nothing in it: the item is not asked again.
  const checked = asked.reply.kind === "proposal"
    ? await checkReply(check, asked.reply.value, { bodyText: source.bodyText, namesText: source.namesText, matchedPeople: people.value.matched })
    : { ok: true as const, value: { values: [], notKnownNames: [], namedPeople: [] } };
  if (!checked.ok) {
    await release(door.context, item, version);
    return failedReply(door, checked.failure);
  }
  const { values, notKnownNames, namedPeople } = checked.value;

  // The entry comes first, so a log that is down stores nothing (FR-018, data-model section 9).
  if (!(await writeEntry(door, item, "proposed", requestId, values.length))) {
    await release(door.context, item, version);
    return problem("log_unavailable");
  }
  const rows = newRowsOf({ itemId: item.id, requestId, user: user.hubUserId, source: source.fields.sourceKind, time: door.context.now.toISOString(), values });
  if (rows.length > 0) {
    const written = await writeRows(door.services.access, requestId, rows);
    if (written === "no_writer" || written.status === "failure") {
      await release(door.context, item, version);
      return written === "no_writer" ? unavailable : failedReply(door, written);
    }
  }
  const marked = await markStored(door.context, item, version, { requestId, rowCount: rows.length, notKnownNames, namedPeople });
  if (marked.status === "failure") return failedReply(door, marked);
  const shown = rows.map((row, index) => ({ id: row.id, field: values[index].field, shown: values[index].shown }));
  return reply(shownView(requestId, shown, notKnownNames, { user }));
}

/** A first request, or the request after a stale one, for an item that is `new` and holds no stored proposal. */
async function firstRequest(door: ProposalDoorCall, item: StoredRecord): Promise<RegisterDoorOutcome> {
  if (item.sourceType === "note") return notSent(door, item, "not_sent_note", "not_for_notes");
  const user = await door.context.reader.user();
  const choice = await chooseFields(door.context.reader.request.store, user);
  if (choice.kind === "unavailable") return unavailable;
  if (choice.kind === "switched_off") return notSent(door, item, "ai_switched_off", "switched_off");
  // Without the assistant or the log writer nothing could be asked for or kept: the same answer as an assistant that is down.
  if (door.services.ai === undefined || door.services.access.aiLogWriter === undefined) return notSent(door, item, "ai_unavailable", "not_available");

  const source = await buildProposalSource(door.context, item.sourceType === "email" ? "email" : "calendar-event", String(item.sourceReference));
  switch (source.kind) {
    case "ready": return requestProposal(door, item, source, choice);
    case "opted_out": return notSent(door, item, "not_sent_opted_out", "opted_out");
    case "source_gone": return notSent(door, item, "source_gone", "source_gone");
    case "unavailable": return notSent(door, item, "ai_unavailable", "not_available");
    default: return failedReply(door, source.failure);
  }
}

/** Inside the item's lock: the item is read again, because the caller before this one may have stored the proposal. */
async function underLock(door: ProposalDoorCall, itemId: string): Promise<RegisterDoorOutcome> {
  const found = await readItemToChange(door.context.reader, OPERATION, itemId, ITEM_FIELDS);
  if ("refusal" in found) return found.refusal;
  const { item } = found;
  const user = await door.context.reader.user();
  if (item.status !== "new") return reply(viewWithoutValues("closed", { user }));
  const state = stateOf(item);
  if (state?.state === "stored") return viewOfStored(door, item, state);
  if (state?.state === "confirming") return reply(viewWithoutValues("closed", { user }));
  if (state?.state === "requested") {
    // Another process may be asking: it is not made to wait, only told that the proposal is being prepared.
    if (isRequestRunning(state, door.context.now)) return reply(viewWithoutValues("preparing", { user }));
    const recovered = await recoverStale(door, item, state.requestId);
    if (recovered !== undefined) return recovered;
  }
  return firstRequest(door, item);
}

/** The reply of requestCaptureProposal for one item of the user. */
async function serveProposal(door: ProposalDoorCall, itemId: string): Promise<RegisterDoorOutcome> {
  const found = await readItemToChange(door.context.reader, OPERATION, itemId, ITEM_FIELDS);
  if ("refusal" in found) return found.refusal;
  const { item } = found;
  const user = await door.context.reader.user();
  if (item.status !== "new") return reply(viewWithoutValues("closed", { user }));
  const state = stateOf(item);
  // A stored proposal needs no lock: it is only read.
  if (state?.state === "stored") return viewOfStored(door, item, state);
  const worked = await withProposalLock(itemId, () => underLock(door, itemId));
  return worked === "held" ? reply(viewWithoutValues("preparing", { user })) : worked;
}

/** Serves the call and writes its one line for the BFF log, so a refusal has a line too (T069). */
export async function proposalFor(door: ProposalDoorCall, itemId: string): Promise<RegisterDoorOutcome> {
  const served = await serveProposal(door, itemId);
  const result = served.kind === "problem" ? served.problem.kind : served.kind === "ok" ? (served.body as ProposalView).proposalState : served.kind;
  writeCaptureLine(proposalCallLine(door.requestId, result));
  return served;
}
