// What the F-020 confirm tests (T040 to T042, T046) share: opening an item as its owner with a proposal shown, building the
// confirm request that decides every shown value the same way, and reading what a confirm left in the records mock. The
// expected values come from the proposal the door showed and from the answer key, never from what confirm returns.
// Test code only.
import { expect } from "vitest";
import { openAndRequest, itemRow, logRowsOf, proposalStateOf, valuesOf, type ShownValue } from "./ai-capture-door";
import type { DoorReply } from "./record-doors";
import type { StartedSystem } from "./started-system";
import { PLACEHOLDER_CLIENT_ROLE_ID } from "../../data/synthetic/hub-records";
import { captureUserOn, confirmBodyOf } from "../support/capture-calls";
import { rowsOf, scopeOf, sensitivityOf } from "../support/register-pack";

export type Decision = "accepted" | "edited" | "rejected";

export interface OpenedWithProposal {
  owner: Awaited<ReturnType<typeof captureUserOn>>;
  review: DoorReply;
  proposal: DoorReply;
  itemId: string;
}

/** The owner asks for the proposal (the second call the screen makes), then opens the review, so its version is the current one. */
export async function openWithProposal(system: StartedSystem, userId: string, itemId: string): Promise<OpenedWithProposal> {
  const proposal = await openAndRequest(system, userId, itemId);
  if (proposal.status !== 200 || proposal.body.proposalState !== "shown") throw new Error(`No proposal was shown: ${proposal.status} ${proposal.text}`);
  const owner = await captureUserOn(system, userId);
  const review = await owner.open(itemId);
  if (review.status !== 200) throw new Error(`The item did not open: ${review.status} ${review.text}`);
  return { owner, review, proposal, itemId };
}

type Person = { person: string; role: string };

/** An internal person of the pack in the network scope at `general`, which a network engager may link. */
function anInternalPerson(): string {
  const found = rowsOf("contacts").find((row) => row.srih_persontype === "internal" && scopeOf(row) === "network" && sensitivityOf(row) === "general");
  if (!found) throw new Error("The pack holds no internal person in the network scope at general.");
  return String(found.contactid);
}

/**
 * The request in which every shown value is carried out unchanged: the summary, each topic, each person, each role as a
 * link, and the sentiment. A draft commitment is left out of the request (a deadline can only be rejected until the
 * commitments are built). `change` may edit the request and the outcomes before they are sent.
 */
export function acceptingEverything(opened: OpenedWithProposal): { body: Record<string, any>; outcomes: Array<{ valueId: string; valueState: Decision }> } { // eslint-disable-line @typescript-eslint/no-explicit-any -- a request is edited freely by each test
  const { review, proposal } = opened;
  const shown = valuesOf(proposal);
  const of = (field: string): ShownValue[] => shown.filter((value) => value.field === field);
  const base = confirmBodyOf(review);

  const roles: Person[] = of("roles").map((value) => ({ person: String(value.value.personId), role: String(value.value.roleId) }));
  const proposedPeople = of("people").map((value) => String(value.value.personId));
  const withRole = new Set(roles.map((entry) => entry.person));
  // A person the screen matched keeps the role it proposes; a person only the assistant named needs a role of the user's.
  const others: Person[] = base.people.filter((entry) => !withRole.has(entry.person));
  for (const personId of proposedPeople) {
    if (!withRole.has(personId) && !others.some((entry) => entry.person === personId)) others.push({ person: personId, role: base.people[0]?.role ?? roles[0]?.role });
  }

  // The confirm rule asks for someone from the user's own organisation. The review shows the user as a colleague with no
  // record to link, so the person the user adds is a synthetic internal person of the pack.
  if (!others.some((entry) => entry.role === PLACEHOLDER_CLIENT_ROLE_ID)) others.push({ person: anInternalPerson(), role: PLACEHOLDER_CLIENT_ROLE_ID });

  const summary = of("summary")[0];
  const sentiment = of("sentiment")[0];
  const body: Record<string, any> = { // eslint-disable-line @typescript-eslint/no-explicit-any -- as above
    ...base, people: [...others, ...roles],
    ...(summary === undefined ? {} : { fields: { summary: String(summary.value.text) } }),
    topics: of("topics").map((value) => String(value.value.topicId)),
  };
  const outcomes = shown.map((value): { valueId: string; valueState: Decision } => ({ valueId: value.valueId, valueState: value.field === "deadlines" ? "rejected" : "accepted" }));
  body.ai = { requestId: proposal.body.requestId, outcomes, ...(sentiment === undefined ? {} : { sentiment: String(sentiment.value.sentiment) }) };
  return { body, outcomes };
}

/** The confirm door's call with the version of the review. */
export const confirmWith = (opened: OpenedWithProposal, body: unknown, key?: string): Promise<DoorReply> =>
  opened.owner.confirmWith(opened.review.body.id, opened.review.body.version, body, key);

/** What shows that a refused confirm saved nothing: the item as it was, no interaction of that subject, no outcome in the log. */
export function expectNothingSaved(system: StartedSystem, opened: OpenedWithProposal, itemBefore: string): void {
  expect(JSON.stringify(itemRow(system, opened.itemId)), "the item is as it was").toBe(itemBefore);
  expect(system.records.readRows("srih_interactions").filter((row) => String(row.srih_subject ?? "") === String(opened.review.body.title)), "no interaction was made").toHaveLength(0);
  expect(logRowsOf(system, opened.itemId).every((row) => row.srih_action === undefined || row.srih_action === null), "no outcome was recorded").toBe(true);
  expect(proposalStateOf(system, opened.itemId)?.state, "the proposal is still stored").toBe("stored");
}

/** The links of a saved interaction, as the store holds them. */
export const linksOf = (system: StartedSystem, interactionId: string) =>
  system.records.readRows("srih_links").filter((row) => String(row._srih_artefact_value ?? "").toLowerCase() === interactionId.toLowerCase());
