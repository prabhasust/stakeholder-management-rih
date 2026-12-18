// F-045 T061 (FR-007, FR-008, FR-014; contracts/policy-watch-bff.openapi.yaml `decideSuggestion`; data-model.md sections 1.4, 2 and 3): a Q4 user
// accepts or rejects one suggested person or issue of a watch item.
//   1 sight and the Q4 right come first (404, then 403 logged), before any input is looked at;
//   2 the headers and body are checked against the contract (400 naming the field);
//   3 one change at a time per (item, target) in this process, then the kept reply of an earlier send with the same key;
//   4 the pair is looked at again now, as this user: a decision row means `already_decided`; a target that is not (or no longer) a suggestion
//     means `not_suggested`, the same reply for a hidden target as for a missing one;
//   5 accept: the link first (idempotent by pair), then the decision row, each with its access-log entry; reject: the decision row only;
//   6 a decision row that loses to a rival's (the store's unique key, 412) archives the link this call made and answers `already_decided`;
//     a decision row that fails some other way keeps the link and answers 503, and the next accept finishes it (DEC-F045-23).
// Who decided is the signed-in user and nothing in the body. The page after the change is the answer.
import type { RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import { canberraDateOf } from "../../../../packages/commitment-rules";
import { checkPersonLink } from "../commitments/commitment-links";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { idFromKey, type Send } from "../api/interaction-retries";
import { decideOnStored, keyOf, problem, problemOfWrite, readyReader, refused, unavailable } from "../api/register-write-doors";
import type { RegisterReader } from "../register/register-reads";
import { decideWatchChange } from "./access";
import { writeWatchChange } from "./audit";
import { servedOnce } from "./idempotency";
import type { PolicyWatchDoorCall, PolicyWatchDoorServices } from "./routes";
import { suggestionReadersOf } from "./suggestion-reads";
import { suggestionsForItems } from "./suggestion-rule";
import { watchItemPage } from "./get-watch-item";
import { suggestionDecisionOf, type SuggestionDecisionInput } from "./watch-input";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ITEM_FIELDS = ["kind", "title", "organisationName", "sensitivity"];

const refusedBecause = (reason: string, extra: { decidedByRole?: string; decidedOutcome?: "accepted" | "rejected" } = {}): RegisterDoorOutcome =>
  ({ kind: "problem", problem: { kind: "refused", reason, ...extra } });
const notSuggested = refusedBecause("not_suggested");

/** Changes to one (item, target) pair run one after the other in this process, so two users deciding at once do not both reach the store. */
const running = new Map<string, Promise<unknown>>();
async function oneAtATime<T>(pair: string, change: () => Promise<T>): Promise<T> {
  const before = running.get(pair) ?? Promise.resolve();
  const mine = before.catch(() => undefined).then(change);
  running.set(pair, mine);
  try { return await mine; } finally { if (running.get(pair) === mine) running.delete(pair); }
}

/**
 * Who decided, by role. A signed-in user cannot read another user's roles, so only the caller's own is known; for anyone else the answer
 * names the two roles that can decide (ASSUMPTION, implementation-notes.md: it never names a person).
 */
const OTHER_DECIDER = "S&E Lead or Data Steward";
const roleNameOf = (roles: readonly string[]): string => (roles.includes("se_lead") ? "S&E Lead" : roles.includes("data_steward") ? "Data Steward" : OTHER_DECIDER);

/** The decision row of a pair, if any. */
async function decisionOf(reader: RegisterReader, itemId: string, input: SuggestionDecisionInput) {
  const read = await reader.listAll("watch-decision", { where: { watchItem: itemId, targetKind: input.targetKind, target: input.targetId }, fields: ["outcome", "decidedBy"], includeArchived: true });
  return read.ok ? { ok: true as const, row: read.value.rows[0] } : read;
}

async function alreadyDecided(reader: RegisterReader, row: StoredRecord): Promise<RegisterDoorOutcome> {
  const user = await reader.user();
  const byCaller = typeof row.decidedBy === "string" && row.decidedBy.toLowerCase() === user.hubUserId.toLowerCase();
  return refusedBecause("already_decided", { decidedByRole: byCaller ? roleNameOf(user.roles) : OTHER_DECIDER, decidedOutcome: row.outcome === "rejected" ? "rejected" : "accepted" });
}

/** The existing active link between the item and the target, if there is one (a link made by a decision that did not finish, or by hand). */
async function activeLinkOf(reader: RegisterReader, itemId: string, input: SuggestionDecisionInput) {
  if (input.targetKind === "person") {
    const read = await reader.listAll("link", { where: { artefact: itemId, person: input.targetId }, fields: ["person"] }, undefined, { artefactsAreCommitmentIds: true });
    return read.ok ? { ok: true as const, row: read.value.rows[0] } : read;
  }
  const read = await reader.listAll("watch-item-issue", { where: { watchItem: itemId, issue: input.targetId }, fields: ["issue"] });
  return read.ok ? { ok: true as const, row: read.value.rows[0] } : read;
}

/** Whether the target is a suggestion to this user now (the rule is run again with this user's reads). */
async function isSuggestedNow(reader: RegisterReader, itemId: string, item: StoredRecord, input: SuggestionDecisionInput) {
  const suggested = await suggestionsForItems(
    [{ id: itemId, organisationName: String(item.organisationName ?? ""), scope: String(item.scope ?? "") }], suggestionReadersOf(reader),
  );
  if (!suggested.ok) return suggested;
  const shown = suggested.value.get(itemId);
  const found = input.targetKind === "person" ? shown?.people.some((entry) => entry.personId === input.targetId) : shown?.issues.some((entry) => entry.issueId === input.targetId);
  return { ok: true as const, suggested: found === true };
}

/** The role check of an accepted person, and F-006's `edit` on an accepted issue; the refusal to answer with, or undefined. */
async function targetProblem(reader: RegisterReader, input: SuggestionDecisionInput): Promise<RegisterDoorOutcome | undefined> {
  if (input.outcome !== "accept") return undefined;
  if (input.targetKind === "issue") {
    const decided = await decideOnStored(reader, "decideSuggestion", "edit", "issue", input.targetId, ["title"]);
    return "refusal" in decided ? decided.refusal : undefined;
  }
  const checked = await checkPersonLink(reader, input.targetId, input.role as string);
  if ("failure" in checked) return problemOfWrite(reader, checked.failure);
  if (!("refusal" in checked)) return undefined;
  if (checked.refusal === "wrong_side_role") return refusedBecause("role_side_mismatch");
  return checked.refusal === "retired_value" ? refused("role") : notSuggested;
}

export async function decideSuggestionDoor(services: PolicyWatchDoorServices, call: PolicyWatchDoorCall): Promise<RegisterDoorOutcome> {
  const itemId = (call.route.id ?? "").toLowerCase();
  if (!UUID.test(itemId)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  // The reads of a decision are not logged one by one: the entry of a decision is the change itself, one for the link and one for the
  // decision (data-model section 7; shown suggestions are not logged, FR-014). Reads that gather rows write no entry of their own.
  reader.request.gathered = [];

  const decided = await decideWatchChange(reader, "decideSuggestion", itemId, ITEM_FIELDS);
  if ("refusal" in decided) return decided.refusal;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const input = suggestionDecisionOf(call.body);
  if (!input.ok) return refused(input.field);

  let first = true;
  // A repeat is decided again (it may now be refused); the first call has just been decided above.
  const decideAgain = async (): Promise<RegisterDoorOutcome | undefined> => {
    if (first) { first = false; return undefined; }
    const again = await decideWatchChange(reader, "decideSuggestion", itemId, ITEM_FIELDS);
    return "refusal" in again ? again.refusal : undefined;
  };
  const send: Send = { claims: call.claims, operation: call.route.operation, id: itemId, key: idempotency.key };
  return servedOnce(services, call, idempotency.key, decideAgain, () =>
    oneAtATime(`${itemId} ${input.value.targetKind} ${input.value.targetId}`, () => decide(services, reader, itemId, decided.row, input.value, send)));
}

async function decide(
  services: PolicyWatchDoorServices, reader: RegisterReader, itemId: string, item: StoredRecord, input: SuggestionDecisionInput, send: Send,
): Promise<RegisterDoorOutcome> {
  const fail = (failure: Parameters<typeof problemOfWrite>[1]) => problemOfWrite(reader, failure);
  const earlier = await decisionOf(reader, itemId, input);
  if (!earlier.ok) return fail(earlier.failure);
  if (earlier.row !== undefined) return alreadyDecided(reader, earlier.row);

  // A pair with a link and no decision is the half-done accept of DEC-F045-23: another accept finishes it, nothing else may.
  const existing = await activeLinkOf(reader, itemId, input);
  if (!existing.ok) return fail(existing.failure);
  const finishing = existing.row !== undefined;
  if (finishing && input.outcome === "reject") return notSuggested;
  if (!finishing) {
    const suggested = await isSuggestedNow(reader, itemId, item, input);
    if (!suggested.ok) return fail(suggested.failure);
    if (!suggested.suggested) return notSuggested;
  }
  const refusedTarget = await targetProblem(reader, input);
  if (refusedTarget) return refusedTarget;

  let linkId = existing.row?.id;
  let madeLink = false;
  if (input.outcome === "accept" && !finishing) {
    const made = await makeLink(services, reader, itemId, input, send);
    if (!made.ok) return fail(made.failure);
    linkId = made.id;
    madeLink = true;
  }

  const event = input.outcome === "accept" ? "suggestionAccepted" : "suggestionRejected";
  const decisionFields: RecordFields = {
    watchItem: itemId, targetKind: input.targetKind, target: input.targetId, outcome: input.outcome === "accept" ? "accepted" : "rejected",
    ...(linkId === undefined ? {} : { link: linkId }),
  };
  const written = await writeWatchChange(reader.request, event, undefined, () => reader.request.store.createRecord("watch-decision", decisionFields, idFromKey(send, "decision")));
  if (written.status === "failure") {
    if (written.error.category !== "conflict") return fail(written);
    // A rival decided between our read and our write: the store's unique key says so. Our link, if we made it, is set aside.
    if (madeLink && linkId !== undefined) await archiveLink(reader, input, linkId);
    const rival = await decisionOf(reader, itemId, input);
    return rival.ok && rival.row !== undefined ? alreadyDecided(reader, rival.row) : problem("outcome_unknown");
  }
  const page = await watchItemPage(services, reader, itemId);
  return page.kind === "ok" ? page : problem("outcome_unknown");
}

/** Makes the link of an accepted suggestion, with its own log entry; the answer is the new link's id, or the failure. */
async function makeLink(services: PolicyWatchDoorServices, reader: RegisterReader, itemId: string, input: SuggestionDecisionInput, send: Send) {
  const table = input.targetKind === "person" ? "link" : "watch-item-issue";
  const id = idFromKey(send, `link ${input.targetKind} ${input.targetId}`);
  const today = canberraDateOf((services.now ?? (() => new Date()))());
  const fields: RecordFields = input.targetKind === "person"
    ? { person: input.targetId, artefact: `watch-item:${itemId}`, role: input.role as string, linkType: "mentioned", roleSource: "user", linkDate: today }
    : { watchItem: itemId, issue: input.targetId, linkSource: "suggestion" };
  const made = await writeWatchChange(reader.request, "watchLinkMade", undefined, () => reader.request.store.createRecord(table, fields, id));
  return made.status === "success" ? { ok: true as const, id: made.value.id } : { ok: false as const, failure: made };
}

/** Sets aside the link a lost accept made (archive, never delete). A failure here is not hidden: the link then shows under links. */
async function archiveLink(reader: RegisterReader, input: SuggestionDecisionInput, linkId: string): Promise<void> {
  const table = input.targetKind === "person" ? "link" : "watch-item-issue";
  const read = await reader.request.store.readRecord(table, linkId, ["person"]);
  if (read.status !== "success") return;
  await writeWatchChange(reader.request, "watchLinkRemoved", linkId, () => reader.request.store.updateRecord(table, linkId, String(read.value.version), { state: "archived" }));
}
