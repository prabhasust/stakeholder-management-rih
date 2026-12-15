// F-020 T044, T052 (FR-011, FR-012, FR-013, FR-020, FS-ROL-03; plan "Confirm rules" AC-01 to AC-07; CR-F020-03 a, b; CR-F020-04):
// what a confirm does with the `ai` part of its request, before it writes anything.
//   1 the item must hold a stored proposal, and the part must name it (AC-01)
//   2 every value shown now has exactly one outcome, and no outcome is for a value that is not shown (AC-02)
//   3 `accepted` and `edited` must match what the request carries (AC-03 to AC-05)
//   4 the server decides each link's role source from those outcomes, never the browser (AC-06)
//   5 each commitment sent is complete, has an owner who may own it, and is one the user may create (AC-07, commitment-checks.ts)
// The answer is what the confirm's one change set needs: the role-source decision, the sentiment, and the `confirming` state
// that goes into the item's update, so the outcomes and the commitments to make are kept with the item until the second phase
// has written them (ADR-F020-04). A refusal saves nothing.
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import { refusal } from "../../../../../packages/access-model";
import { AI_OUTCOME_MISMATCH, AI_VALUE_UNKNOWN, SENTIMENT_MASKED, aiValuesUnresolved } from "../../api/capture-refusals";
import type { RegisterDoorOutcome } from "../../api/register-door-call";
import { problemOfWrite, refusedAndLogged, unavailable } from "../../api/register-write-doors";
import type { AiDecisions } from "../../interactions/confirmed-write";
import type { InteractionInput } from "../../interactions/interaction-write-input";
import type { RegisterReader } from "../../register/register-reads";
import type { AiPart } from "./ai-part-request";
import { readStoredProposal, type StoredProposal, type ViewValue } from "./ai-suggestion-log";
import { checkContextOf } from "./check-context";
import {
  acceptedAsDrafted, commitmentProblem, draftOwnersOf, editedFromDraft, isComplete, notAllowedAndLogged, pendingCommitmentsOf,
  type CommitmentContext, type DraftOwners,
} from "./commitment-checks";
import { mayCreateCommitments, type CheckContext } from "./proposal-checks";
import { stateOf } from "./proposal-state";
import type { AiProposalState, LogAction, RowOutcome } from "./proposal-types";

const OPERATION = "confirmCaptureItem";

type Confirming = Extract<AiProposalState, { state: "confirming" }>;

/** What a confirm with a stored proposal needs for its one change set. */
export interface AiConfirmation {
  decisions: AiDecisions;
  confirming: Confirming;
}

export interface AiConfirmContext {
  reader: RegisterReader;
  userAddress: string;
  /** How F-021's owner rule judges a named owner (their groups, as F-009 last saw them). */
  groupsOfNamedUser?: CommitmentContext["groupsOfNamedUser"];
}

/** What the request carries that an outcome is compared with. */
interface Request {
  input: InteractionInput;
  ai?: AiPart;
  /** The hub user each shown draft proposes as its owner, by the draft's value id. */
  draftOwners: DraftOwners;
}

const lower = (value: unknown): string => String(value).toLowerCase();

// ----- AC-03, AC-04: what `accepted` and `edited` mean for each field -----

interface Meaning {
  /** The value is in the request exactly as proposed. `valueId` is the shown value's row id. */
  accepted(shown: Record<string, unknown>, request: Request, valueId: string): boolean;
  /** The field is in the request with a different value. A field with no `edited` can only be accepted or rejected. */
  edited?(shown: Record<string, unknown>, request: Request, valueId: string): boolean;
}

/** The commitment the request carries for one draft, if it carries one. */
const entryOf = (request: Request, valueId: string) => request.ai?.commitments.find((entry) => entry.valueId === valueId);

const hasPerson = (request: Request, personId: unknown): boolean => (request.input.people ?? []).some((link) => link.person === lower(personId));
const hasLink = (request: Request, shown: Record<string, unknown>): boolean =>
  (request.input.people ?? []).some((link) => link.person === lower(shown.personId) && link.role === lower(shown.roleId));

const MEANINGS: Record<string, Meaning> = {
  summary: {
    accepted: (shown, { input }) => input.texts.summary === shown.text,
    edited: (shown, { input }) => typeof input.texts.summary === "string" && input.texts.summary !== "" && input.texts.summary !== shown.text,
  },
  sentiment: {
    accepted: (shown, { ai }) => ai?.sentiment === shown.sentiment,
    edited: (shown, { ai }) => typeof ai?.sentiment === "string" && ai.sentiment !== shown.sentiment,
  },
  topics: { accepted: (shown, { input }) => (input.topics ?? []).includes(lower(shown.topicId)) },
  people: { accepted: (shown, request) => hasPerson(request, shown.personId) },
  // An organisation is the person's, so it is accepted with the person it was proposed for.
  organisations: { accepted: (shown, request) => hasPerson(request, shown.personId) },
  roles: {
    accepted: (shown, request) => hasLink(request, shown),
    edited: (shown, request) => !hasLink(request, shown) && hasPerson(request, shown.personId),
  },
  // A draft is a commitment in the request's `ai.commitments`. One with no date or no owner can never equal it, so it is edited.
  deadlines: {
    accepted: (shown, request, valueId) => acceptedAsDrafted(entryOf(request, valueId), shown, request.draftOwners.get(valueId)),
    edited: (shown, request, valueId) => editedFromDraft(entryOf(request, valueId), shown, request.draftOwners.get(valueId)),
  },
};

function matchesRequest(state: LogAction, value: ViewValue, request: Request): boolean {
  if (state === "rejected") return true;
  const meaning = MEANINGS[value.field];
  const test = state === "accepted" ? meaning?.accepted : meaning?.edited;
  return test !== undefined && test(value.shown, request, value.id);
}

// ----- AC-02: what is still waiting -----

/** The name a waiting value is called in the message. An unresolved role is a missing role (FR-011). */
function nameOf({ field, shown }: ViewValue): string {
  if (field === "summary" || field === "sentiment") return field;
  if (field === "roles") return `${String(shown.roleName)} (missing role)`;
  return String(field === "deadlines" ? shown.title : shown.name);
}

/** Each commitment sent is for a draft that was shown and was accepted or edited, and for one draft only once. */
function commitmentsSentProblem(shown: StoredProposal, request: Request): RegisterDoorOutcome | undefined {
  const sent = request.ai?.commitments ?? [];
  const drafts = new Set(shown.values.filter((value) => value.field === "deadlines").map((value) => value.id));
  if (sent.some((entry) => !drafts.has(entry.valueId))) return AI_VALUE_UNKNOWN;
  if (new Set(sent.map((entry) => entry.valueId)).size !== sent.length) return AI_OUTCOME_MISMATCH;
  const decidedAs = new Map((request.ai?.outcomes ?? []).map((outcome) => [outcome.valueId, outcome.valueState]));
  return sent.some((entry) => decidedAs.get(entry.valueId) === "rejected") ? AI_OUTCOME_MISMATCH : undefined;
}

/** The refusal for the outcomes, or nothing when each shown value has exactly one outcome that matches the request. */
function outcomeProblem(shown: StoredProposal, request: Request): RegisterDoorOutcome | undefined {
  const outcomes = request.ai?.outcomes ?? [];
  const byId = new Map(shown.values.map((value) => [value.id, value]));
  if (outcomes.some((outcome) => !byId.has(outcome.valueId))) return AI_VALUE_UNKNOWN;
  if (new Set(outcomes.map((outcome) => outcome.valueId)).size !== outcomes.length) return AI_OUTCOME_MISMATCH;
  const decided = new Set(outcomes.map((outcome) => outcome.valueId));
  const waiting = shown.values.filter((value) => !decided.has(value.id));
  if (waiting.length > 0) return aiValuesUnresolved(waiting.map(nameOf));
  const sentProblem = commitmentsSentProblem(shown, request);
  if (sentProblem) return sentProblem;
  return outcomes.some((outcome) => !matchesRequest(outcome.valueState, byId.get(outcome.valueId)!, request)) ? AI_OUTCOME_MISMATCH : undefined;
}

// ----- the stored proposal, as the user is shown it now -----

/** The values shown now. With AI off, or every field Off, none is shown and every row is closed `rejected` (PC-08). */
async function shownNow(context: AiConfirmContext, item: StoredRecord, requestId: string): Promise<StoredProposal | RegisterDoorOutcome> {
  const { reader, userAddress } = context;
  const found = await checkContextOf(reader, userAddress, item);
  if (found.kind === "unavailable") return unavailable;
  if (found.kind === "failed") return problemOfWrite(reader, found.failure);
  const check: CheckContext = found.kind === "ready"
    ? found.check
    : { reader, user: await reader.user(), internalSourcePeople: new Set(), fieldsOn: new Set() };
  const read = await readStoredProposal(check, item.id, requestId);
  return read.ok ? read.value : problemOfWrite(reader, read.failure);
}

const isRefusal = (found: StoredProposal | RegisterDoorOutcome): found is RegisterDoorOutcome => "kind" in found;

// ----- the answer -----

/** Only a row about a person says which person, so the log can say what was decided about them. */
const personOf = ({ field, shown }: ViewValue): { person?: string } => (field === "people" || field === "roles" ? { person: lower(shown.personId) } : {});

/** The outcome of every row: those decided, and those no longer shown, which are recorded `rejected`. */
function rowOutcomesOf(shown: StoredProposal, ai: AiPart | undefined): RowOutcome[] {
  const decided = new Map((ai?.outcomes ?? []).map((outcome) => [outcome.valueId, outcome.valueState]));
  return [
    ...shown.values.map((value) => ({ row: value.id, action: decided.get(value.id)!, ...personOf(value) })),
    ...shown.notShownIds.map((row): RowOutcome => ({ row, action: "rejected" })),
  ];
}

/** AC-06: a link is `ai-confirmed` only when its person and role are an AI suggested role the user accepted unchanged. */
function roleSourceDecisionOf(shown: StoredProposal, ai: AiPart | undefined): AiDecisions["roleSourceOf"] {
  const accepted = new Set((ai?.outcomes ?? []).filter((outcome) => outcome.valueState === "accepted").map((outcome) => outcome.valueId));
  const roles = shown.values.filter((value) => value.field === "roles" && accepted.has(value.id));
  const confirmedLinks = new Set(roles.map((value) => `${lower(value.shown.personId)} ${lower(value.shown.roleId)}`));
  return (link) => (confirmedLinks.has(`${link.person} ${link.role}`) ? "ai-confirmed" : "user");
}

/** A sentiment sent by a user without the column profile is refused and the refusal is logged (FR-022, AC-07). */
async function maskedSentimentRefusal(reader: RegisterReader, request: Request): Promise<RegisterDoorOutcome | undefined> {
  if (request.ai?.sentiment === undefined || request.ai.sentiment === null) return undefined;
  if ((await reader.user()).holdsColumnProfile) return undefined;
  const logged = await refusedAndLogged(reader, OPERATION, "create", "interaction", refusal("action_not_allowed"));
  return logged.kind === "problem" && logged.problem.kind === "log_unavailable" ? logged : SENTIMENT_MASKED;
}

/**
 * A commitment sent by a user whose role may not create commitments at all is refused and the refusal is logged (AC-07). This is
 * asked before the outcomes, because such a user is offered no draft: any commitment they send names a draft they never saw.
 */
async function noRightToCreateRefusal(reader: RegisterReader, request: Pick<Request, "ai">): Promise<RegisterDoorOutcome | undefined> {
  if (request.ai === undefined || request.ai.commitments.length === 0) return undefined;
  const user = await reader.user();
  if (mayCreateCommitments(user)) return undefined;
  return notAllowedAndLogged(reader, OPERATION, refusal("action_not_allowed"));
}

/** The commitments the request sends for accepted and edited drafts, once each draft is known to be one of those. */
async function commitmentsRefusal(context: AiConfirmContext, request: Request): Promise<RegisterDoorOutcome | undefined> {
  const sent = request.ai?.commitments ?? [];
  if (sent.length === 0) return undefined;
  const { scope, sensitivity } = request.input;
  return commitmentProblem(
    { reader: context.reader, groupsOfNamedUser: context.groupsOfNamedUser, operation: OPERATION }, sent, { scope: String(scope), sensitivity: String(sensitivity) },
  );
}

/** The commitments to make in the second phase, and nothing for a request that sent none. */
function pendingFrom(itemId: string, request: Request): Confirming["commitments"] {
  return pendingCommitmentsOf(itemId, (request.ai?.commitments ?? []).filter(isComplete));
}

/**
 * Checks the `ai` part against the item's stored proposal and the rest of the request. Nothing is read or written for an item
 * with no stored proposal and no `ai` part: the confirm is then F-018's own.
 */
export async function confirmAiPart(
  context: AiConfirmContext, item: StoredRecord, asked: Pick<Request, "input" | "ai">, interactionId: string,
): Promise<{ confirmation?: AiConfirmation } | { refusal: RegisterDoorOutcome }> {
  const state = stateOf(item);
  const stored = state?.state === "stored" ? state : undefined;
  if (stored === undefined) return asked.ai === undefined ? {} : { refusal: AI_VALUE_UNKNOWN };
  if (asked.ai !== undefined && asked.ai.requestId !== stored.requestId) return { refusal: AI_VALUE_UNKNOWN };
  const noRight = await noRightToCreateRefusal(context.reader, asked);
  if (noRight) return { refusal: noRight };

  const shown = await shownNow(context, item, stored.requestId);
  if (isRefusal(shown)) return { refusal: shown };
  const owners = await draftOwnersOf(context.reader, shown.values);
  if (!owners.ok) return { refusal: problemOfWrite(context.reader, owners.failure) };
  const request: Request = { ...asked, draftOwners: owners.value };
  const refused = await maskedSentimentRefusal(context.reader, request) ?? outcomeProblem(shown, request) ?? await commitmentsRefusal(context, request);
  if (refused) return { refusal: refused };

  const sentiment = request.ai?.sentiment ?? undefined;
  return {
    confirmation: {
      decisions: { roleSourceOf: roleSourceDecisionOf(shown, request.ai), ...(sentiment && { sentiment }) },
      confirming: {
        state: "confirming", requestId: stored.requestId, interactionId, outcomes: rowOutcomesOf(shown, request.ai),
        commitments: pendingFrom(item.id, request),
      },
    },
  };
}
