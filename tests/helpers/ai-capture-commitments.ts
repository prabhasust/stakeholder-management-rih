// What the F-020 draft commitment tests share (T048, T049): finding the two drafts of the showcase email, building the
// `ai.commitments` entry for one, deciding a value in a request, and reading the commitments the records mock holds.
// Expected values come from the proposal the door showed and the answer key, never from what confirm returns. Test code only.
import { randomUUID } from "node:crypto";
import type { ShownValue } from "./ai-capture-door";
import { valuesOfField } from "./ai-capture-door";
import type { OpenedWithProposal } from "./ai-capture-confirm";
import { callBackend, type DoorReply } from "./record-doors";
import type { StartedSystem } from "./started-system";

type Request = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a request is edited freely by each test

/** The showcase email's two drafts: the hard one has a due date, the soft one (a vague date) has none (SYN-MSY-03). */
export function draftsOf(opened: OpenedWithProposal): { hard: ShownValue; soft: ShownValue } {
  const drafts = valuesOfField(opened.proposal, "deadlines");
  const hard = drafts.find((draft) => draft.value.dueDate !== null);
  const soft = drafts.find((draft) => draft.value.dueDate === null);
  if (hard === undefined || soft === undefined) throw new Error("The showcase email did not show one hard and one soft draft.");
  return { hard, soft };
}

/** The hub user a person record is paired with: an owner of a commitment is a hub user, a draft names the person. */
export function hubUserOfPerson(system: StartedSystem, personId: string): string {
  const row = system.records.readRow("contacts", personId);
  return String(row?._srih_hubuser_value);
}

/** The owner a draft proposes, as the hub user the commitment would be owned by. */
export const ownerOfDraft = (system: StartedSystem, draft: ShownValue): string =>
  hubUserOfPerson(system, String((draft.value.owner as { personId: string }).personId));

/** The `ai.commitments` entry that carries a draft exactly as shown, for `accepted`. `changes` makes it an edit. */
export function entryOf(system: StartedSystem, draft: ShownValue, changes: Record<string, unknown> = {}): Request {
  const { title, madeBy, dueDate, owner } = draft.value as { title: string; madeBy: string; dueDate: string | null; owner: { personId: string } | null };
  return {
    valueId: draft.valueId, title, madeBy, dueDate, status: "open",
    owner: owner === null ? null : hubUserOfPerson(system, owner.personId),
    ...changes,
  };
}

/** Sets the outcome of one shown value in a request. */
export function decide(body: Request, valueId: string, valueState: "accepted" | "edited" | "rejected"): void {
  body.ai.outcomes = body.ai.outcomes.map((outcome: { valueId: string }) => (outcome.valueId === valueId ? { ...outcome, valueState } : outcome));
}

/** Puts `entries` in the request's `ai.commitments`. */
export function withCommitments(body: Request, entries: Request[]): void {
  body.ai.commitments = entries;
}

/** POST /api/v1/capture/ai-follow-ups/runs as one user: the session tick's call, with a new key as each tick has. */
export async function runFollowUps(system: StartedSystem, userId: string): Promise<DoorReply> {
  return callBackend(system, await system.tokenFor(userId), "POST", "/api/v1/capture/ai-follow-ups/runs", { headers: { "idempotency-key": randomUUID() } });
}

/** The commitments the records mock holds. */
export const commitmentRows = (system: StartedSystem) => system.records.readRows("srih_commitments");

/** The commitments made from one interaction. */
export const commitmentsOfInteraction = (system: StartedSystem, interactionId: string) =>
  commitmentRows(system).filter((row) => String(row._srih_sourceinteraction_value ?? "").toLowerCase() === interactionId.toLowerCase());
