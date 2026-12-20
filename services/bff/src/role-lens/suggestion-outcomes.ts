// F-015 T034 (FR-011, FR-014, FR-016; data-model section 2, I-SUG-1 to I-SUG-5): what a save of a draft does with the role suggestions
// the form showed. The form sends, in `people`, each row it kept with the suggestion it came from (`suggestion`), and in
// `rejectedSuggestions` each suggestion the user removed. This works out, before anything is written:
//   - the refusals: a suggestion that is not shown for this draft (also one named on a confirmed interaction), a row for another person
//     than the suggestion's, and a shown suggestion left with no decision (the one W-19 sentence, naming the people left);
//   - the role source of each new link, derived here and never taken from the body: `ai-confirmed` when a kept row's role is the
//     suggested role, `user` otherwise (I-SUG-3);
//   - the outcomes (`accepted`, `edited`, `rejected`, with the user and the time, both set here). A user token never writes the AI
//     Suggestion log (RS-28a, DEC-F015-COORD-02), so the door sends the links first, as the user, and then these outcomes through
//     the log writer, all or none. A suggestion that is not shown gets no outcome and blocks nothing
//     (I-SUG-2); a suggestion row is never changed after its outcome is set (RS-31 refuses that in the store).
// A failed read of the settings or of the suggestions is 503 and nothing changes (fail closed).
import type { AiSuggestionOutcome, StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";
import { problemOfWrite, refused, unavailable } from "../api/register-write-doors";
import { rememberDraftOwners } from "../access/access-reads";
import type { InteractionInput } from "../interactions/interaction-write-input";
import type { RegisterReader } from "../register/register-reads";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import { prefilledRolesOf, SettingsUnavailable, shownRoleSuggestions } from "./role-suggestions";

/** The W-19 sentence of a shown suggestion left undecided; the people left are named, as F-016's own sentence names them. */
const undecided = (names: readonly string[]): RegisterDoorOutcome =>
  ({ kind: "problem", problem: { kind: "bad_request", field: "people", detail: `Every person needs a role. Choose a role or remove: ${names.join(", ")}.` } });

export interface SuggestionPlan {
  /** The outcomes. The log writer sets them once the links are saved: a user token never writes the log (RS-28a, DEC-F015-COORD-02). */
  outcomes: AiSuggestionOutcome[];
  /** The pairs of person and role (`person role`, lower case) whose new link is `ai-confirmed`. */
  confirmedPairs: ReadonlySet<string>;
}

const NOTHING: SuggestionPlan = { outcomes: [], confirmedPairs: new Set() };

export async function suggestionPlanOf(
  services: RegisterDoorServices, call: Pick<RegisterDoorCall, "claims" | "requestId">, reader: RegisterReader, token: string,
  id: string, stored: StoredRecord, input: InteractionInput, hubUserId: string, now: Date,
): Promise<SuggestionPlan | RegisterDoorOutcome> {
  const kept = (input.people ?? []).flatMap((member) => (member.suggestions ?? []).map((suggestion) => ({ suggestion, member })));
  const rejected = input.rejectedSuggestions ?? [];
  if (stored.status !== "draft") return kept.length > 0 || rejected.length > 0 ? refused("people") : NOTHING;
  if (input.people === undefined && input.rejectedSuggestions === undefined) return NOTHING;
  // The door has read this draft as the user already, so reading its links below does not read it again (NFR-001 budget).
  if (typeof stored.responsiblePerson === "string") {
    rememberDraftOwners(reader.request, [{ id: stored.id, status: stored.status, responsiblePerson: stored.responsiblePerson }]);
  }

  let shown;
  let prefilled;
  try {
    shown = await shownRoleSuggestions(services, call, reader, token, id);
    prefilled = await prefilledRolesOf(reader, shown.rows, shown.personById);
  } catch (error) {
    if (error instanceof SettingsUnavailable) return unavailable;
    if (error instanceof TimelineReadFailure) return problemOfWrite(reader, error.failure);
    throw error;
  }
  const rowOf = new Map(shown.rows.map((row) => [row.id.toLowerCase(), row]));

  // One body for every way a suggestion can be wrong: not shown here, or on a row for another person (I-SUG-5: nothing is named).
  for (const { suggestion, member } of kept) {
    const row = rowOf.get(suggestion);
    if (row === undefined || String(row.suggestedPerson).toLowerCase() !== member.person) return refused("people");
  }
  if (rejected.some((suggestion) => !rowOf.has(suggestion))) return refused("people");

  const decided = new Set([...kept.map((one) => one.suggestion), ...rejected]);
  const left = shown.rows.filter((row) => !decided.has(row.id.toLowerCase()));
  if (left.length > 0) return undecided(left.map((row) => String(shown.personById.get(String(row.suggestedPerson))?.fullName ?? "")));

  const confirmedPairs = new Set<string>();
  const outcomes: Array<{ row: StoredRecord; action: "accepted" | "edited" | "rejected" }> = [];
  for (const { suggestion, member } of kept) {
    const row = rowOf.get(suggestion)!;
    const accepted = prefilled.get(row.id)?.id.toLowerCase() === member.role;
    if (accepted) confirmedPairs.add(`${member.person} ${member.role}`);
    outcomes.push({ row, action: accepted ? "accepted" : "edited" });
  }
  for (const suggestion of rejected) outcomes.push({ row: rowOf.get(suggestion)!, action: "rejected" });

  // `user` and `time` are set here (never by a store rule, never from the body).
  const set = outcomes.map(({ row, action }): AiSuggestionOutcome => ({ id: row.id, action, user: hubUserId, time: now.toISOString() }));
  return { outcomes: set, confirmedPairs };
}

/**
 * A save sent again after the first send's reply was lost: the links may stand while the outcomes were never written (the log
 * writer sets them after the links). The suggestions are no longer shown, so `suggestionPlanOf` refuses them; this finishes the
 * work instead. It sets an outcome only on a row that is still pending, is about this interaction and this person, and only
 * when the link the outcome claims is held now. Anything else is left alone.
 */
export async function lostOutcomesOf(
  reader: RegisterReader, interactionId: string, input: InteractionInput, held: ReadonlyArray<{ person: string; role: string | null }>,
  hubUserId: string, now: Date,
): Promise<AiSuggestionOutcome[]> {
  const holds = (person: string, role: string) => held.some((pair) => pair.person.toLowerCase() === person && pair.role?.toLowerCase() === role);
  const pendingOf = async (suggestion: string) => {
    const read = await reader.readOne("ai-suggestion", suggestion, ["targetRecord", "field", "suggestedPerson", "suggestedValue", "action"]);
    const row = read.ok ? read.value : undefined;
    const pending = row !== undefined && (row.action ?? null) === null && row.field === "roles" && row.targetRecord === `interaction:${interactionId}`;
    return pending ? row : undefined;
  };
  const outcomes: AiSuggestionOutcome[] = [];
  const stamp = { user: hubUserId, time: now.toISOString() };
  for (const member of input.people ?? []) {
    for (const suggestion of member.suggestions ?? []) {
      const row = await pendingOf(suggestion);
      if (row === undefined || String(row.suggestedPerson).toLowerCase() !== member.person || !holds(member.person, member.role)) continue;
      outcomes.push({ id: suggestion, action: String(row.suggestedValue).toLowerCase() === member.role ? "accepted" : "edited", ...stamp });
    }
  }
  for (const suggestion of input.rejectedSuggestions ?? []) {
    if (await pendingOf(suggestion) !== undefined) outcomes.push({ id: suggestion, action: "rejected", ...stamp });
  }
  return outcomes;
}
