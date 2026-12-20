// Confirming an item makes one confirmed interaction (FR-016, FR-018, FR-043, BRU-02; data-model §9).
//
// `decideConfirm` runs before the kept reply of an earlier send is looked at, so a user who has lost the right to make
// this interaction is refused even for a repeat (P7). `confirmCapture` runs once for each Idempotency-Key: it checks
// everything the body names, then writes the interaction, the emptied item, the rate record and the waiting files as one
// change set, all or nothing.
import type { ChangeSetResult, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, refusal } from "../../../../packages/access-model";
import { withChangeLogged, withQuestionLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { confirmedEntryWrites, planEntrySets, writeSetsOneByOne } from "../activity/interaction-entries";
import { ALREADY_RECORDED, ITEM_CLOSED, NOTE_MASKED } from "../api/capture-refusals";
import { confirmRuleProblem, linkedRowsOf, peopleProblem, topicsProblem, typeProblem } from "../api/interaction-references";
import { idFromKey, noteSent, wasSent, type Send } from "../api/interaction-retries";
import type { RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";
import { problem, problemOfWrite, refused, refusedAndLogged, unavailable } from "../api/register-write-doors";
import { confirmedInteractionWrites, writesHiddenText } from "../interactions/confirmed-write";
import { CONFIRM_RULE_SENTENCES } from "../interactions/confirm-rules";
import { proposedAccessOf, type InteractionInput } from "../interactions/interaction-write-input";
import type { UserDocuments } from "../documents/documents-gateway";
import type { UserNotes } from "../onenote/notes-gateway";
import type { UserMail } from "../outlook/mail-gateway";
import type { RegisterReader } from "../register/register-reads";
import { recordedInteractions } from "./already-recorded";
import { captureAccessOf, type CaptureAccess } from "./capture-access";
import { confirmAiPart, type AiConfirmation } from "./ai/confirm-ai-part";
import { runFollowUps } from "./ai/follow-ups";
import { isCurrentVersion } from "./ai/proposal-state";
import { withIdentityLock } from "./capture-locks";
import { withCaptureChangeRecorded, type CaptureRecording } from "./capture-logging";
import { ownRateRecords, ownWaitingAttachments } from "./capture-records";
import { confirmRequestOf, type ConfirmRequest } from "./confirm-request";
import { confirmedSourceOf, type ConfirmedSource } from "./confirm-source";
import { confirmChangeSets, idsTriedAtConfirm, type ConfirmChangeSets } from "./confirm-writes";
import { emptiedValuesOf } from "./inbox-items";
import { ONENOTE_PAGE, storePageDocument, titleOf } from "./onenote-page";
import { readItemToChange } from "./item-to-change";
import { storeAtConfirm } from "./waiting-attachments";

const OPERATION = "confirmCaptureItem";
// The note text is hidden by the access layer from a user without the column profile.
const ITEM_FIELDS = [
  "sourceType", "status", "sourceReference", "sharedIdentity", "interaction", "scope", "sensitivity", "noteText",
  // F-020: the proposal's state, and the item's people, which the checks of the AI suggestions are made against.
  "aiProposal", "proposedMatches", "proposedSummaryAndFields",
];
const MOST_NAME = 255;

export interface ConfirmContext extends CaptureRecording {
  /** The user's sign-in address, which F-020 needs to find the source's people again when it checks the AI suggestions. */
  userAddress: string;
  mail?: UserMail;
  notes?: UserNotes;
  documents?: UserDocuments;
}

export interface DecidedConfirm {
  item: StoredRecord;
  request: ConfirmRequest;
}

/** One send of a confirm: the version of the item the user reviewed, and the key it came with. */
export interface ConfirmSend {
  version: string;
  send: Send;
  services: RegisterDoorServices;
}

type Refused = { refusal: RegisterDoorOutcome };

/** Whether the user may make this interaction from this item at all. Every refusal is logged. */
export async function decideConfirm(reader: RegisterReader, itemId: string, body: object): Promise<DecidedConfirm | Refused> {
  const proposed = proposedAccessOf(body);
  if (!proposed) return { refusal: refused("scope") };
  const found = await readItemToChange(reader, OPERATION, itemId, ITEM_FIELDS);
  if ("refusal" in found) return found;
  const user = await reader.user();

  // A note's text goes into the interaction's notes, which this user could not see (FR-042). A OneNote page's text is
  // opinion text too, and it is stored as a document, so it is the same refusal.
  if ((found.item.sourceType === "note" || found.item.sourceType === ONENOTE_PAGE) && !user.holdsColumnProfile) {
    const logged = await refusedAndLogged(reader, OPERATION, "create", "capture-item", refusal("action_not_allowed"), itemId);
    const logFailed = logged.kind === "problem" && logged.problem.kind === "log_unavailable";
    return { refusal: logFailed ? logged : NOTE_MASKED };
  }
  // F-016 decides a create on the values it would have, as a draft the user is responsible for.
  const decision = decideAction(user, "create", factsOf("interaction", { ...proposed, responsiblePerson: user.hubUserId, status: "draft" }));
  if (!decision.allowed) return { refusal: await refusedAndLogged(reader, OPERATION, "create", "interaction", decision) };
  const request = confirmRequestOf(body);
  if ("refusal" in request) return request;
  if (writesHiddenText(user, request.input.texts)) {
    return { refusal: await refusedAndLogged(reader, OPERATION, "create", "interaction", refusal("action_not_allowed")) };
  }
  // A note's text becomes the interaction's notes, unless the user sent their own edit of it (FR-042).
  if (found.item.sourceType === "note" && found.item.noteText) {
    request.input.texts.notes ??= String(found.item.noteText);
  }
  return { item: found.item, request };
}

/**
 * F-016 confirms only where the store can say whether an interaction has links the user may not read (CR-F016-09:
 * simulated mode until its conditions are met). Capture is closed wherever that is. The interaction does not exist yet,
 * so "not found" is a good answer to the question.
 */
async function confirmClosedHere(reader: RegisterReader, interactionId: string): Promise<RegisterDoorOutcome | undefined> {
  const { store } = reader.request;
  if (store.hasHiddenLinks === undefined) return unavailable;
  const asked = await withQuestionLogged(reader.request, {
    operation: "hasHiddenLinks", name: "hidden_links", storeTable: storeTableOf("interaction"), id: interactionId,
    ask: () => store.hasHiddenLinks!(interactionId),
  });
  if (asked.status === "success" || asked.error.category === "not_found") return undefined;
  return problemOfWrite(reader, asked);
}

/** F-016's checks of what the interaction names: its type, topics, people and roles, and the confirm rule. */
async function namedRecordsProblem(reader: RegisterReader, input: InteractionInput): Promise<RegisterDoorOutcome | undefined> {
  const { interactionType, people = [], topics = [] } = input;
  const refusedChoice = await typeProblem(reader, interactionType!) ?? await topicsProblem(reader, topics, new Set());
  if (refusedChoice) return refusedChoice;
  const rows = await linkedRowsOf(reader, people);
  if ("kind" in rows) return rows;
  const refusedPerson = peopleProblem(rows, people, []);
  if (refusedPerson) return refusedPerson;
  const broken = await confirmRuleProblem(reader, rows.roles, people, interactionType!);
  if (broken?.kind !== "problem") return broken;
  // Capture's contract names the broken rule in `field`; F-016's sentence for it is kept.
  const rule = Object.entries(CONFIRM_RULE_SENTENCES).find(([, sentence]) => sentence === broken.problem.detail)?.[0];
  return rule ? { kind: "problem", problem: { ...broken.problem, field: rule } } : broken;
}

async function changeSetsFor(
  context: ConfirmContext, { item, request }: DecidedConfirm, source: ConfirmedSource, send: Send, ai?: AiConfirmation,
): Promise<ConfirmChangeSets | Refused> {
  const { reader } = context;
  const user = await reader.user();
  const rates = await ownRateRecords(reader.request, { where: { captureItem: item.id }, fields: ["confirmed"], pageSize: 1 });
  if (rates.status === "failure") return { refusal: problemOfWrite(reader, rates) };
  const [rate] = rates.value.records;

  const idOf = (part: string) => idFromKey(send, part);
  const interactionId = idOf("interaction");
  const sharedIdentity = item.sharedIdentity ? String(item.sharedIdentity) : null;
  return confirmChangeSets(
    {
      interactionWrites: confirmedInteractionWrites(request.input, user.hubUserId, source.acceptance, sharedIdentity, idOf, context.now, ai?.decisions),
      itemUpdate: {
        action: "update", table: "capture-item", id: item.id, version: item.version,
        // F-020 (CR-F020-03 b): the outcomes wait on the item until the second phase writes them to the log.
        changes: { status: "confirmed", interaction: interactionId, ...emptiedValuesOf(item.sourceType), ...(ai && { aiProposal: JSON.stringify(ai.confirming) }) },
      },
      waiting: {
        itemId: item.id, interactionId, messageRef: String(item.sourceReference), user: user.hubUserId,
        ...captureAccessOf(user), confirmedAt: context.now,
      },
    },
    rate && { id: rate.id, version: rate.version },
    source.keptFiles,
  );
}

/** The contract's ConfirmResult. The version is read back, as F-016 does. */
async function confirmed(
  reader: RegisterReader, interactionId: string, attachments: Array<{ name: string; state: string }>,
): Promise<RegisterDoorOutcome> {
  const read = await reader.request.store.readRecord("interaction", interactionId, ["status"]);
  if (read.status === "failure") return problem("outcome_unknown");
  return { kind: "ok", status: 201, body: { interactionId, version: String(read.value.version), attachments } };
}

/** The answer to a send whose confirm happened but whose reply was lost. */
async function confirmedEarlier(reader: RegisterReader, interactionId: string): Promise<RegisterDoorOutcome> {
  const files: Array<{ name: string; state: string }> = [];
  let cursor: string | undefined;
  do {
    // A stored file's row is archived, and it is still one of the files of this confirm.
    const rows = await ownWaitingAttachments(reader.request, {
      where: { interaction: interactionId }, fields: ["attachmentName", "attachmentState"], includeArchived: true,
      pageSize: 100, cursor,
    });
    if (rows.status === "failure") return problem("outcome_unknown");
    files.push(...rows.value.records.filter((row) => row.attachmentName)
      .map((row) => ({ name: String(row.attachmentName), state: String(row.attachmentState) })));
    cursor = rows.value.nextCursor;
  } while (cursor !== undefined);
  return confirmed(reader, interactionId, files);
}

/** The check at confirm: nothing is created when a colleague's interaction is found, or when it cannot be looked for. */
async function recordedProblem(reader: RegisterReader, item: StoredRecord): Promise<RegisterDoorOutcome | undefined> {
  if (!item.sharedIdentity) return undefined;
  const found = await recordedInteractions(reader, String(item.sharedIdentity));
  if (!found.ok) return problemOfWrite(reader, found.failure);
  return found.value.length > 0 ? ALREADY_RECORDED : undefined;
}

/** What a written confirm change set leaves to do. */
interface Saved {
  sets: ConfirmChangeSets;
  written: ChangeSetResult;
  keptFiles: ConfirmedSource["keptFiles"];
  /** The item was left `confirming`: the second phase of confirm has outcomes to record. */
  hasFollowUps: boolean;
  /** A OneNote page to store as a document now the interaction is saved. */
  page?: ConfirmedSource["page"];
}

/** Checks everything, then writes the confirm change set: all of it or none. */
async function saveInteraction(
  context: ConfirmContext, decided: DecidedConfirm, { send, services }: ConfirmSend,
): Promise<Saved | Refused> {
  const { reader } = context;
  const { item, request } = decided;
  const refusedAsRecorded = await recordedProblem(reader, item);
  if (refusedAsRecorded) return { refusal: refusedAsRecorded };
  const source = await confirmedSourceOf({ mail: context.mail, notes: context.notes }, item, request.attachments);
  if ("refusal" in source) return source;
  // F-020: the user's decisions on the AI suggestions are checked before F-016's checks of the people and roles they changed.
  const ai = await confirmAiPart({ ...context, groupsOfNamedUser: services.groupsOfNamedUser }, item, request, idFromKey(send, "interaction"));
  if ("refusal" in ai) return ai;
  const refusedReference = await namedRecordsProblem(reader, request.input);
  if (refusedReference) return { refusal: refusedReference };
  const sets = await changeSetsFor(context, decided, source, send, ai.confirmation);
  if ("refusal" in sets) return sets;

  // F-035 (CR-F035-03 C): the same `interaction-confirmed` entries as F-016's confirm. Their ids come from the confirmation (the
  // capture item), so a second call writes nothing twice. Those that fit join the confirm set; the rest are written first.
  const entryWrites = await confirmedEntryWrites(reader, idFromKey(send, "interaction"), item.id, (request.input.people ?? []).map((entry) => entry.person), context.now);
  if ("failure" in entryWrites) return { refusal: problemOfWrite(reader, entryWrites.failure) };
  const planned = planEntrySets(entryWrites.entries, sets.confirm.length);
  sets.confirm.push(...planned.beside);

  noteSent(services, send);
  const written = await withCaptureChangeRecorded(context, {
    step: "confirmed", action: "edit", itemId: item.id, scope: String(item.scope),
    sensitivity: item.sensitivity as CaptureAccess["sensitivity"],
    // The new interaction has its own entry in the access log, beside the item's.
    call: () => withChangeLogged(reader.request, {
      operation: OPERATION, action: "create", storeTable: storeTableOf("interaction"), id: undefined,
      newIdOf: () => idFromKey(send, "interaction"),
      call: async () => await writeSetsOneByOne((set) => reader.applyChangeSet(set), planned.before) ?? reader.applyChangeSet(sets.confirm),
    }),
  });
  if (written.status === "failure") return { refusal: problemOfWrite(reader, written) };
  return { sets, written: written.value, keptFiles: source.keptFiles, page: source.page, hasFollowUps: ai.confirmation !== undefined };
}

export async function confirmCapture(
  context: ConfirmContext, decided: DecidedConfirm, confirmSend: ConfirmSend,
): Promise<RegisterDoorOutcome> {
  const { reader } = context;
  const { item } = decided;
  const { version, send, services } = confirmSend;
  if (item.status !== "new") {
    const isOwnRepeat = item.status === "confirmed" && wasSent(services, send);
    return isOwnRepeat ? confirmedEarlier(reader, String(item.interaction)) : ITEM_CLOSED;
  }
  // F-020: the version before a proposal request's claim is still the item's (the claim wrote it while the screen was open).
  if (!isCurrentVersion(item, version)) return problem("conflict");

  const interactionId = idFromKey(send, "interaction");
  const closedHere = await confirmClosedHere(reader, interactionId);
  if (closedHere) return closedHere;
  // One at a time for one email or meeting, so two colleagues confirming at once give one interaction (FR-020).
  const lockedOn = String(item.sharedIdentity || item.id);
  const saved = await withIdentityLock(lockedOn, () => saveInteraction(context, decided, confirmSend));
  if ("refusal" in saved) return saved.refusal;

  // F-033: a OneNote page's one document is made after the interaction it belongs to. The reply names it, as it names a stored file.
  const attachments = saved.page
    ? [{ name: titleOf(saved.page).slice(0, MOST_NAME), state: await storePageDocument({ ...context, operation: OPERATION }, { itemId: item.id, interactionId, page: saved.page }) }]
    : await storeKeptFiles(context, item.id, saved);
  if (saved.hasFollowUps) await finishFollowUpsNow(context, services, item.id);
  return confirmed(reader, interactionId, attachments);
}

/**
 * The second phase of confirm, straight after the interaction is saved (ADR-F020-04). Whatever happens here the confirm has
 * succeeded: an item it could not finish is finished by a later run. A run that is already going for this user is left alone.
 */
async function finishFollowUpsNow(context: ConfirmContext, services: RegisterDoorServices, itemId: string): Promise<void> {
  try {
    await runFollowUps({ reader: context.reader, securityEvents: context.securityEvents, now: context.now, services }, itemId);
  } catch {
    // Left for the next run: the item still says `confirming`.
  }
}

/** Stores what it can of the kept files now. The interaction is saved whatever happens here (FR-024). */
async function storeKeptFiles(context: ConfirmContext, itemId: string, { sets, written, keptFiles }: Saved) {
  if (keptFiles.length === 0) return [];
  const remainder = sets.remainderId ? written.written.find((row) => row.id === sets.remainderId)! : undefined;
  const rowIds = idsTriedAtConfirm(itemId, keptFiles);
  const states = await storeAtConfirm(
    { ...context, operation: OPERATION }, rowIds,
    remainder && { id: remainder.id, version: remainder.version, followUps: sets.followUps },
  );
  return keptFiles.map((file, position) => ({
    name: file.name.slice(0, MOST_NAME), state: states.get(rowIds[position]) ?? "waiting",
  }));
}
