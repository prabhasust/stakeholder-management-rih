// F-016 (FR-013 to FR-021, FR-035; contracts/interaction-bff.openapi.yaml): the write side of an interaction.
//   POST   /api/v1/interactions                createInteraction
//   PATCH  /api/v1/interactions/{id}           updateInteraction
//   POST   /api/v1/interactions/{id}/confirm   confirmInteraction (no body)
//   POST   /api/v1/interactions/{id}/removal   removeInteraction (archive or soft delete)
//   POST   /api/v1/interactions/{id}/restore   restoreInteraction
//   DELETE /api/v1/interactions/{id}           refuseHardDelete
//
// A changing door does these steps, in this order, as every F-014 write door does:
//   1 checks its headers (Idempotency-Key; If-Match on a change) and its body against the contract's limits, and refuses
//     with 400 naming the first one at fault, before the store is asked anything (interaction-write-input.ts);
//   2 decides as the signed-in user with F-006: a create on the facts it would have, a change on the stored interaction
//     (one the user may not open is the same 404 as a missing one; a refusal is logged and answered 403);
//   3 gives the kept reply of an earlier send with the same key, if there is one (decided first, then replayed);
//   4 checks what the body names (type, topics, people), read as the user;
//   5 writes the interaction, its links and its topics as one change set, all or none, logged through F-006;
//   6 answers the id and the version the interaction is at now.
// Who is asking, who owns the interaction and its state come from the verified token and from F-006, never the body.
import { randomUUID } from "node:crypto";
import type { ChangeSetWrite, RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, refusal } from "../../../../packages/access-model";
import { decideInteractionEdit } from "../access/access-changes";
import { withChangeLogged, withQuestionLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { newInteractionWrites, sourceFieldsOf, writesHiddenText } from "../interactions/confirmed-write";
import { idFromKey, noteSent, wasSent, type Send } from "./interaction-retries";
import { createFailureResult, type ConnectorResult } from "../../../../connectors/shared/result";
import { confirmedEntryWrites, planEntrySets, writeSetsOneByOne } from "../activity/interaction-entries";
import { isRemoval, removalFacts, REMOVAL_FIELDS, type Removal } from "../interactions/removal";
import { interactionChangeOf, interactionCreateOf, proposedAccessOf, type InteractionInput, type PersonOnInteraction } from "../interactions/interaction-write-input";
import { isRemoved } from "../interactions/interaction-view";
import type { RegisterReader } from "../register/register-reads";
import { checkSource } from "../interactions/source-view";
import { SettingsUnavailable, shownRoleSuggestions } from "../role-lens/role-suggestions";
import { lostOutcomesOf, suggestionPlanOf } from "../role-lens/suggestion-outcomes";
import { writeOutcomes } from "../capture/ai/ai-suggestion-log";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import { CONFIRM_RULE_SENTENCES } from "../interactions/confirm-rules";
import { confirmRuleProblem, linkedRowsOf, peopleProblem, problemOfInteractionWrite, topicsProblem, typeProblem, type LinkedPair } from "./interaction-references";
import type { InteractionDoorCall } from "./interaction-doors";
import type { RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { clock, keyOf, once, problem, problemOfWrite, readyReader, refused, refusedAndLogged, unavailable, versionOf } from "./register-write-doors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The most writes one change set holds (record store contract). */
const MOST_WRITES = 60;
const LINK_FIELDS = ["person", "role", "linkDate"];
/** The sentences of two refusals of `people`; the screens show them and no other detail (interaction-messages.ts). */
const HIDDEN_PEOPLE = "This interaction includes people you cannot see. Ask the record owner to make this change.";
const TOO_MANY_CHANGES = "That is too many changes to the people at once. Save some of them first, then make the rest.";
/** What a write door is given beyond a read door: the interaction's id, and the two write headers. */
export interface InteractionWriteCall extends InteractionDoorCall {
  operation: "createInteraction" | "updateInteraction" | "confirmInteraction" | "removeInteraction" | "restoreInteraction" | "refuseHardDelete";
  id?: string;
  headers: { idempotencyKey?: string; ifMatch?: string };
}

const routeOf = (call: InteractionWriteCall) => ({ operation: call.operation, id: call.id });
const checkedId = (call: InteractionWriteCall): RegisterDoorOutcome | undefined => (call.id !== undefined && UUID.test(call.id) ? undefined : refused("id"));
const dateOf = (instant: string): string => instant.slice(0, 10);
const sendOf = (call: InteractionWriteCall, key: string): Send => ({ claims: call.claims, operation: call.operation, id: call.id?.toLowerCase(), key });
const refusedPeopleWith = (detail: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field: "people", detail } });

/**
 * The refusal of a confirm or a date change when the interaction has a link the user may not read: the hub could not
 * count that person or move their link (FR-019, FR-021). It names and counts nobody. Each question is written to the
 * access log (CR-F016-09 condition 2).
 */
export async function hiddenLinkProblem(reader: RegisterReader, id: string): Promise<RegisterDoorOutcome | undefined> {
  const asked = await hiddenLinksAsked(reader, id);
  if ("kind" in asked) return asked;
  return asked.hidden ? refusedPeopleWith(HIDDEN_PEOPLE) : undefined;
}

/**
 * The one question to the store about links the user may not read (logged once): whether there are any, and whether one of them has
 * no role (F-015 CR-F015-03 B). The answer is two yes or no values; no name, id or count of a hidden link comes back.
 */
async function hiddenLinksAsked(reader: RegisterReader, id: string): Promise<{ hidden: boolean; hiddenWithoutRole: boolean } | RegisterDoorOutcome> {
  const { store } = reader.request;
  if (store.hasHiddenLinks === undefined) return unavailable;
  const asked = await withQuestionLogged(reader.request, {
    operation: "hasHiddenLinks", name: "hidden_links", storeTable: storeTableOf("interaction"), id,
    ask: () => store.hasHiddenLinks!(id),
  });
  if (asked.status === "failure") return problemOfWrite(reader, asked);
  return asked.value;
}

/** The version an interaction is at now, read as the user; the reply to a change. Unknown if it cannot be read back. */
async function versionNow(reader: RegisterReader, id: string): Promise<{ version: string } | RegisterDoorOutcome> {
  const read = await reader.request.store.readRecord("interaction", id, ["status"]);
  return read.status === "success" ? { version: String(read.value.version) } : problem("outcome_unknown");
}

/**
 * The writes of one change, applied together or not at all. One write alone is not a change set (the store takes 2 to
 * 60), so it is sent as the single create or update it is.
 */
async function applyLogged(
  reader: RegisterReader, operation: string, writes: ChangeSetWrite[], entrySets: readonly ChangeSetWrite[][] = [],
): Promise<{ id: string } | RegisterDoorOutcome> {
  if (writes.length > MOST_WRITES) return refusedPeopleWith(TOO_MANY_CHANGES);
  const storeTable = storeTableOf("interaction");
  const [first] = writes;
  // F-035 (CR-F035-03 C): the activity entries that did not fit beside the change are written first, each set alone, and the
  // change itself last, so no entry is listed before the interaction is confirmed. All of it is one logged change.
  const withEntrySets = <T>(call: () => Promise<ConnectorResult<T>>) => entrySets.length === 0 ? call : async (): Promise<ConnectorResult<T>> =>
    await writeSetsOneByOne((set) => reader.applyChangeSet(set), entrySets) ?? call();
  // The type the interaction write sends, if any: a store refusal of a retired type is answered as one (F-034 FR-026).
  const sent = first.action === "create" ? first.fields : first.action === "update" ? first.changes : {};
  const typeCode = typeof sent.interactionType === "string" ? sent.interactionType : undefined;
  if (writes.length === 1 && first.action === "create") {
    const created = await withChangeLogged(reader.request, {
      operation, action: "create", storeTable, id: undefined,
      call: () => reader.request.store.createRecord(first.table, first.fields, first.id), newIdOf: (made) => made.id,
    });
    return created.status === "success" ? { id: created.value.id } : problemOfInteractionWrite(reader, created, typeCode);
  }
  if (writes.length === 1 && first.action === "update") {
    const changed = await withChangeLogged(reader.request, {
      operation, action: "edit", storeTable, id: first.id, call: withEntrySets(() => reader.request.store.updateRecord(first.table, first.id, first.version, first.changes)),
    });
    return changed.status === "success" ? { id: first.id } : problemOfInteractionWrite(reader, changed, typeCode);
  }
  // The interaction is the first write of every change set; a create names it once the store has made it.
  const interactionId = "id" in first ? first.id : undefined;
  const isCreate = first.action === "create";
  const written = await withChangeLogged(reader.request, {
    operation, action: isCreate ? "create" : "edit", storeTable, id: isCreate ? undefined : interactionId,
    call: withEntrySets(() => reader.applyChangeSet(writes)), newIdOf: isCreate ? () => interactionId! : undefined,
  });
  return written.status === "success" ? { id: interactionId! } : problemOfInteractionWrite(reader, written, typeCode);
}

/** POST /interactions. */
export async function createInteractionDoor(services: RegisterDoorServices, call: InteractionWriteCall): Promise<RegisterDoorOutcome> {
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const input = interactionCreateOf(call.body);
  // F-006 decides a create on the scope and level it asks for alone, so that decision comes before the rest of the body
  // is judged: a user who may not create there is refused 403 whatever else is wrong. With no valid scope and level
  // there is nothing to decide, and the body is refused 400.
  const proposed = proposedAccessOf(call.body);
  if (proposed === undefined) return refused(input.ok ? "scope" : input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  // A new interaction is judged by the values it would be saved with: a Draft the signed-in user is responsible for.
  const decision = decideAction(user, "create", factsOf("interaction", { ...proposed, responsiblePerson: user.hubUserId, status: "draft" }));
  if (!decision.allowed) return refusedAndLogged(reader, "createInteraction", "create", "interaction", decision);
  if (!input.ok) return refused(input.field);
  if (writesHiddenText(user, input.value.texts)) return refusedAndLogged(reader, "createInteraction", "create", "interaction", refusal("action_not_allowed"));
  const send = sendOf(call, key.key);

  return once(services, { claims: call.claims, route: routeOf(call) }, key.key, async () => {
    // An earlier send of this key may have made the interaction and lost its reply: it is then the answer.
    const id = idFromKey(send, "interaction");
    const made = await reader.request.store.readRecord("interaction", id, ["status"]);
    if (made.status === "success") return { kind: "ok", body: { id, version: String(made.value.version) }, status: 201 };
    if (made.error.category !== "not_found") return problemOfWrite(reader, made);

    const { interactionType, people = [], topics = [], source } = input.value;
    const refusedType = await typeProblem(reader, interactionType!) ?? await topicsProblem(reader, topics, new Set());
    if (refusedType) return refusedType;
    const rows = await linkedRowsOf(reader, people);
    if ("kind" in rows) return rows;
    const refusedReference = peopleProblem(rows, people, []) ?? await sourceProblem(services, call, source);
    if (refusedReference) return refusedReference;

    const writes = newInteractionWrites(
      input.value, user.hubUserId, { status: "draft", ...sourceFieldsOf(source) }, (part) => idFromKey(send, part),
    );
    const applied = await applyLogged(reader, "createInteraction", writes);
    if ("kind" in applied) return applied;
    const now = await versionNow(reader, applied.id);
    return "version" in now ? { kind: "ok", body: { id: applied.id, version: now.version }, status: 201 } : now;
  });
}

/** The links of an interaction the user may open, as the change compares them with the new list. */
async function currentLinksOf(reader: RegisterReader, id: string) {
  const listed = await reader.listAll("link", { where: { artefact: id }, fields: LINK_FIELDS, pageSize: 100 });
  return listed.ok ? listed.value.rows : undefined;
}

/** A stored link as a pair. A draft's link may have no role. */
const pairOfLink = (link: StoredRecord): LinkedPair => ({ person: String(link.person), role: typeof link.role === "string" ? link.role : null });

/** The writes that bring the links from what they are to the new list: new pairs are created, dropped ones archived. */
function linkWrites(
  id: string, stored: StoredRecord, current: readonly StoredRecord[], wanted: readonly LinkedPair[], newDate: string | undefined,
): ChangeSetWrite[] {
  const pairOf = (person: unknown, role: unknown) => `${String(person)} ${String(role)}`;
  const wantedPairs = new Set(wanted.map((entry) => pairOf(entry.person, entry.role)));
  const currentPairs = new Set(current.map((link) => pairOf(link.person, link.role)));
  const dropped: ChangeSetWrite[] = current.filter((link) => !wantedPairs.has(pairOf(link.person, link.role)))
    .map((link) => ({ action: "update", table: "link", id: link.id, version: link.version, changes: { state: "archived" } }));
  const kept: ChangeSetWrite[] = newDate === undefined ? [] : current.filter((link) => wantedPairs.has(pairOf(link.person, link.role)))
    .map((link) => ({ action: "update", table: "link", id: link.id, version: link.version, changes: { linkDate: newDate } }));
  const added: ChangeSetWrite[] = wanted.filter((entry) => !currentPairs.has(pairOf(entry.person, entry.role))).map((entry) => ({
    action: "create", table: "link", id: randomUUID(),
    fields: {
      person: entry.person, artefact: `interaction:${id}`, linkType: "attendee", role: entry.role, roleSource: "user",
      linkDate: newDate ?? dateOf(String(stored.occurredAt)),
    },
  }));
  return [...dropped, ...kept, ...added];
}

/** The ids of the topics the interaction holds now. */
async function heldTopicIdsOf(reader: RegisterReader, id: string): Promise<ReadonlySet<string> | RegisterDoorOutcome> {
  const related = await reader.request.store.listRelated("interaction", id, "topics", { fields: ["name"] });
  if (related.status === "failure") return problemOfWrite(reader, related);
  return new Set(related.value.records.map((topic) => topic.id.toLowerCase()));
}

/** The writes that bring the topics from what they are to the new list. */
function topicWrites(id: string, current: ReadonlySet<string>, wanted: readonly string[]): ChangeSetWrite[] {
  return [
    ...[...current].filter((topic) => !wanted.includes(topic)).map((targetId): ChangeSetWrite => ({ action: "disassociate", table: "interaction", id, relationship: "topics", targetId })),
    ...wanted.filter((topic) => !current.has(topic)).map((targetId): ChangeSetWrite => ({ action: "associate", table: "interaction", id, relationship: "topics", targetId })),
  ];
}

/** The changes to the interaction's own row: the fields the body sent, in the store's names. */
function rowChangesOf(input: InteractionInput): RecordFields {
  return {
    ...(input.subject === undefined ? {} : { subject: input.subject }),
    ...(input.interactionType === undefined ? {} : { interactionType: input.interactionType }),
    ...(input.occurredAt === undefined ? {} : { occurredAt: input.occurredAt }),
    ...sourceFieldsOf(input.source),
    ...input.texts,
  };
}

/**
 * A chosen source is read once as the user before it is kept (FR-024). One the user cannot open is 400 naming `source`;
 * one that could not be read just now is the retryable 503, so nothing is saved on a guess.
 */
async function sourceProblem(services: RegisterDoorServices, call: InteractionWriteCall, source: InteractionInput["source"]): Promise<RegisterDoorOutcome | undefined> {
  if (source === undefined || source === null) return undefined;
  if (services.access.sources === undefined) return unavailable;
  const checked = await checkSource(services.access.sources, call.claims, call.requestId, source);
  if (checked === "ok") return undefined;
  return checked === "not_openable" ? refused("source") : unavailable;
}

/**
 * The link writes of a change, or the 400 for a list of people that is refused or that would leave a confirmed
 * interaction breaking the confirm rule (FR-019, FR-021). The rule is checked again for a new list and for a new type.
 *
 * A link whose person the editor may not open is never dropped: the editor was not shown that person, so a list without
 * them is no request to remove them (FR-010). It stays, counts for the rule and moves with the interaction's date.
 * A link the editor may not read at all is not in `current`: a new date is then refused (it could not be moved), and any
 * other change leaves it untouched.
 */
async function changedLinkWrites(
  reader: RegisterReader, id: string, stored: StoredRecord, input: InteractionInput,
): Promise<ChangeSetWrite[] | RegisterDoorOutcome> {
  const { people, occurredAt, interactionType } = input;
  const checksRule = stored.status === "confirmed" && (people !== undefined || interactionType !== undefined);
  // Only another day moves the links, so the same date sent again is no date change.
  const newDate = occurredAt === undefined || dateOf(occurredAt) === dateOf(String(stored.occurredAt)) ? undefined : dateOf(occurredAt);
  if (newDate !== undefined) {
    const hidden = await hiddenLinkProblem(reader, id);
    if (hidden) return hidden;
  }
  if (people === undefined && newDate === undefined && !checksRule) return [];

  const current = await currentLinksOf(reader, id);
  if (current === undefined) return problem("unavailable");
  const held = current.map(pairOfLink);
  const rows = await linkedRowsOf(reader, [...held, ...(people ?? [])]);
  if ("kind" in rows) return rows;
  const refusedPeople = people === undefined ? undefined : peopleProblem(rows, people, held);
  if (refusedPeople) return refusedPeople;

  const unseen = held.filter((pair) => !rows.people.has(pair.person.toLowerCase()));
  const after: LinkedPair[] = people === undefined ? held : [...people, ...unseen];
  if (checksRule) {
    const broken = await confirmRuleProblem(reader, rows.roles, after, interactionType ?? String(stored.interactionType));
    if (broken) return broken;
  }
  if (people === undefined && newDate === undefined) return [];
  return linkWrites(id, stored, current, after, newDate);
}

/** PATCH /interactions/{id}: only what is sent changes; `people` and `topics` are the whole new lists. */
export async function updateInteractionDoor(services: RegisterDoorServices, call: InteractionWriteCall): Promise<RegisterDoorOutcome> {
  const idRefusal = checkedId(call);
  if (idRefusal) return idRefusal;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const input = interactionChangeOf(call.body);
  if (!input.ok) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.id!.toLowerCase();

  // The interaction as the user may open it: another user's draft, a hidden one and a missing one are one 404 (FS-ACC-04).
  await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure !== undefined) return problemOfWrite(reader, settingsFailure);
  const read = await reader.readOne("interaction", id, ["status", "occurredAt", "state", "removal", "interactionType"]);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  if (read.value === undefined || isRemoved(read.value)) return problem("not_found");
  const stored = read.value;
  const decision = await decideInteractionEdit(reader.request, id, stored);
  if ("status" in decision) return problemOfWrite(reader, decision);
  if (!decision.allowed) return refusedAndLogged(reader, "updateInteraction", "edit", "interaction", decision, id);
  if (writesHiddenText(await reader.user(), input.value.texts)) {
    return refusedAndLogged(reader, "updateInteraction", "edit", "interaction", refusal("action_not_allowed"), id);
  }
  const send = sendOf(call, key.key);

  return once(services, { claims: call.claims, route: routeOf(call) }, key.key, async () => {
    const { interactionType, topics } = input.value;
    // What the interaction holds is read first: a retired topic it already has is no new choice.
    const heldTopics = topics === undefined ? new Set<string>() : await heldTopicIdsOf(reader, id);
    if ("kind" in heldTopics) return heldTopics;
    const refusedReference = (interactionType === undefined ? undefined : await typeProblem(reader, interactionType))
      ?? (topics === undefined ? undefined : await topicsProblem(reader, topics, heldTopics))
      ?? await sourceProblem(services, call, input.value.source);
    if (refusedReference) return refusedReference;

    // F-015 FR-014: the role suggestions the form showed are decided with this save, and their outcomes go in the same change set.
    const token = services.access.storeTokenFor(call.claims);
    if (token === undefined) return unavailable;
    const plan = await suggestionPlanOf(services, call, reader, token, id, stored, input.value, (await reader.user()).hubUserId, clock(services));
    // A save sent again after its reply was lost finds its suggestions already decided, so the plan refuses them. The hub cannot tell
    // that from a wrong request, so after an earlier send it says what it says for a moved version: it could not confirm.
    if ("kind" in plan) {
      if (!(wasSent(services, send) && plan.kind === "problem" && plan.problem.kind === "bad_request")) return plan;
      // The links may have been saved while the outcomes were not: the same body finishes them, and the reply is still the lost-reply one.
      const current = await currentLinksOf(reader, id);
      if (current !== undefined && services.access.aiLogWriter !== undefined) {
        const lost = await lostOutcomesOf(reader, id, input.value, current.map(pairOfLink), (await reader.user()).hubUserId, clock(services));
        if (lost.length > 0) await writeOutcomes(services.access, reader.request.caller.requestId, lost);
      }
      return problem("outcome_unknown");
    }

    // A new date moves every link of the interaction with it (data-model: a link's date is the interaction's).
    const writes = await changedLinkWrites(reader, id, stored, input.value);
    if ("kind" in writes) return writes;
    // A new link is `ai-confirmed` only when a kept row took the suggested role; the body never says so (I-SUG-3).
    for (const write of writes) {
      if (write.action === "create" && write.table === "link" && plan.confirmedPairs.has(`${String(write.fields.person)} ${String(write.fields.role)}`)) {
        write.fields.roleSource = "ai-confirmed";
      }
    }
    // The outcomes are not in this change set: only the log writer writes the log (RS-28a), so they follow the links. Without a
    // writer nothing is saved (fail closed).
    if (plan.outcomes.length > 0 && services.access.aiLogWriter === undefined) return unavailable;
    if (topics !== undefined) writes.push(...topicWrites(id, heldTopics, topics));
    // The interaction's own row goes first, on the version the form read: a stale version stops the whole change set.
    writes.unshift({ action: "update", table: "interaction", id, version, changes: rowChangesOf(input.value) });

    const sentBefore = wasSent(services, send);
    noteSent(services, send);
    const applied = await applyLogged(reader, "updateInteraction", writes);
    // After an earlier send of this change, a moved version may be our own work: the hub says it cannot tell, and never
    // that someone else changed it.
    if ("kind" in applied) return sentBefore && applied.kind === "problem" && applied.problem.kind === "conflict" ? problem("outcome_unknown") : applied;
    // The links are saved; now the writer records what the user decided about each suggestion, all or none. If that fails the
    // links stand and the hub says it could not confirm the outcome, as it does for a lost reply; it never says the save failed.
    if (plan.outcomes.length > 0) {
      const recorded = await writeOutcomes(services.access, reader.request.caller.requestId, plan.outcomes);
      if (recorded === "no_writer" || recorded.status === "failure") return problem("outcome_unknown");
    }
    const now = await versionNow(reader, id);
    return "version" in now ? { kind: "ok", body: { id, version: now.version } } : now;
  });
}

/**
 * The confirm rule over the interaction's stored links, as a draft is about to be confirmed (F-016 FR-021; F-015 FR-011, FR-012;
 * data-model section 6). Checked in this order, each refusal one fixed sentence that names, counts and identifies nobody:
 *   C1 a person with no role: a link the user can see with none, a role suggestion the form would show (the owner has not decided it),
 *      or a link the user cannot see with none (answered yes or no by the store). All three give the one sentence, word for word, so
 *      the sentence does not tell the owner that a hidden person exists;
 *   then any other link the user cannot see: F-016's own sentence (the owner cannot judge what they cannot see);
 *   C2 and C3 an internal person and an external one (unless the type is internal only).
 * The settings are read only when a pending suggestion exists (W3), so a draft with none makes no settings read.
 */
async function confirmProblem(
  services: RegisterDoorServices, call: InteractionWriteCall, reader: RegisterReader, id: string, typeCode: string,
): Promise<RegisterDoorOutcome | undefined> {
  const asked = await hiddenLinksAsked(reader, id);
  if ("kind" in asked) return asked;
  const current = await currentLinksOf(reader, id);
  if (current === undefined) return problem("unavailable");
  const links = current.map(pairOfLink);
  const roleMissing = refusedPeopleWith(CONFIRM_RULE_SENTENCES.confirm_rule_role_missing);
  if (links.some((link) => link.role === null) || asked.hiddenWithoutRole) return roleMissing;

  const token = services.access.storeTokenFor(call.claims);
  if (token === undefined) return unavailable;
  try {
    if ((await shownRoleSuggestions(services, call, reader, token, id)).rows.length > 0) return roleMissing;
  } catch (error) {
    if (error instanceof SettingsUnavailable) return unavailable;
    if (error instanceof TimelineReadFailure) return problemOfWrite(reader, error.failure);
    throw error;
  }
  if (asked.hidden) return refusedPeopleWith(HIDDEN_PEOPLE);

  const rows = await linkedRowsOf(reader, links);
  return "kind" in rows ? rows : confirmRuleProblem(reader, rows.roles, links, typeCode);
}

/**
 * POST /interactions/{id}/confirm: the owner turns a draft into a confirmed interaction (FR-021). It takes no body.
 * The owner check comes before the state check, so a user who is not the owner learns nothing about the status: another
 * user's draft is a 404 (the read), and a confirmed interaction is a 403 (G3 item 4, data-model section 6).
 * The state and the rule are judged inside `once`, so a repeat of the same send gets the first reply back.
 */
export async function confirmInteractionDoor(services: RegisterDoorServices, call: InteractionWriteCall): Promise<RegisterDoorOutcome> {
  const idRefusal = checkedId(call);
  if (idRefusal) return idRefusal;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.id!.toLowerCase();

  const user = await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure !== undefined) return problemOfWrite(reader, settingsFailure);
  const read = await reader.readOne("interaction", id, ["status", "occurredAt", "state", "removal", "interactionType", "responsiblePerson"]);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  if (read.value === undefined || isRemoved(read.value)) return problem("not_found");
  const stored = read.value;
  if (stored.responsiblePerson !== user.hubUserId) return refusedAndLogged(reader, "confirmInteraction", "edit", "interaction", refusal("action_not_allowed"), id);
  const decision = await decideInteractionEdit(reader.request, id, stored);
  if ("status" in decision) return problemOfWrite(reader, decision);
  if (!decision.allowed) return refusedAndLogged(reader, "confirmInteraction", "edit", "interaction", decision, id);
  const send = sendOf(call, key.key);

  return once(services, { claims: call.claims, route: routeOf(call) }, key.key, async () => {
    if (stored.status !== "draft") {
      // Confirmed by an earlier send of this key whose reply was lost.
      return wasSent(services, send) ? { kind: "ok", body: { id, version: String(stored.version) } } : refused("status");
    }
    const broken = await confirmProblem(services, call, reader, id, String(stored.interactionType));
    if (broken) return broken;

    // F-035 (CR-F035-03 C): one `interaction-confirmed` entry per linked person and per distinct organisation. The id of each
    // comes from the change (the interaction and the version it is confirmed from), so a second call writes nothing twice.
    const links = await currentLinksOf(reader, id);
    if (links === undefined) return unavailable;
    const entryWrites = await confirmedEntryWrites(reader, id, version, links.map((link) => String(link.person)), (services.now ?? (() => new Date()))());
    if ("failure" in entryWrites) return problemOfWrite(reader, entryWrites.failure);
    // The moment is set in the same write as the status; the store never lets it change afterwards (RS-46, CR-F031-06).
    const confirmWrite: ChangeSetWrite = { action: "update", table: "interaction", id, version, changes: { status: "confirmed", confirmedOn: clock(services).toISOString() } };
    const planned = planEntrySets(entryWrites.entries, 1);

    noteSent(services, send);
    const applied = await applyLogged(reader, "confirmInteraction", [confirmWrite, ...planned.beside], planned.before);
    if ("kind" in applied) return applied;
    const now = await versionNow(reader, id);
    return "version" in now ? { kind: "ok", body: { id, version: now.version } } : now;
  });
}

/** The body of a removal (contract RemovalRequest): the kind, and nothing else. */
function removalOf(body: unknown): { removal: Removal } | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const sent = body as Record<string, unknown>;
  const unknownField = Object.keys(sent).find((name) => name !== "removal");
  if (unknownField !== undefined) return { field: unknownField.slice(0, 60) };
  return isRemoval(sent.removal) ? { removal: sent.removal } : { field: "removal" };
}

/**
 * The interaction a removal or a restore is about, read as the user: one the user may not open (another user's draft, out
 * of scope or level) is the same 404 as a missing one. A removed interaction is read too: it is what a restore is about,
 * and a second removal is answered as such.
 */
async function interactionToChange(reader: RegisterReader, id: string): Promise<{ stored: StoredRecord } | { refusal: RegisterDoorOutcome }> {
  await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure !== undefined) return { refusal: problemOfWrite(reader, settingsFailure) };
  const read = await reader.readOne("interaction", id, REMOVAL_FIELDS);
  if (!read.ok) return { refusal: problemOfWrite(reader, read.failure) };
  return read.value === undefined ? { refusal: problem("not_found") } : { stored: read.value };
}

/**
 * POST /interactions/{id}/removal: archive or soft delete (FR-035). F-006 decides the right of the kind asked for, so a
 * user who holds only the other kind's right is refused 403, and the interaction is kept: state archived and the kind in
 * one write, the links and topics untouched. The change is logged before the store is asked.
 */
export async function removeInteractionDoor(services: RegisterDoorServices, call: InteractionWriteCall): Promise<RegisterDoorOutcome> {
  const idRefusal = checkedId(call);
  if (idRefusal) return idRefusal;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const input = removalOf(call.body);
  if ("field" in input) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.id!.toLowerCase();

  const opened = await interactionToChange(reader, id);
  if ("refusal" in opened) return opened.refusal;
  const { stored } = opened;
  const decision = decideAction(await reader.user(), "delete", removalFacts(stored, input.removal));
  if (!decision.allowed) return refusedAndLogged(reader, "removeInteraction", "delete", "interaction", decision, id);

  const send = sendOf(call, key.key);

  return once(services, { claims: call.claims, route: routeOf(call) }, key.key, async () => {
    if (isRemoved(stored)) {
      // Removed by an earlier send of this key, in the same way, whose reply was lost.
      return wasSent(services, send) && stored.removal === input.removal ? { kind: "ok", body: { id, version: String(stored.version) } } : refused("removal");
    }
    noteSent(services, send);
    const written = await withChangeLogged(reader.request, {
      operation: "removeInteraction", action: "delete", storeTable: storeTableOf("interaction"), id,
      call: () => reader.request.store.updateRecord("interaction", id, version, { state: "archived", removal: input.removal }),
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    return { kind: "ok", body: { id, version: written.value.version } };
  });
}

/**
 * POST /interactions/{id}/restore: bring a removed interaction back (FR-035). It is decided as the right of the kind that
 * removed it, so any current holder of that right in scope may restore it and a person who no longer holds it may not.
 * The page of a removed interaction cannot be read, so the list gives the web no version: when If-Match is not sent the
 * version read here is used. The kept reply of a repeat is given only after the decision is made again.
 */
export async function restoreInteractionDoor(services: RegisterDoorServices, call: InteractionWriteCall): Promise<RegisterDoorOutcome> {
  const idRefusal = checkedId(call);
  if (idRefusal) return idRefusal;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.id!.toLowerCase();

  const opened = await interactionToChange(reader, id);
  if ("refusal" in opened) return opened.refusal;
  const { stored } = opened;
  const send = sendOf(call, key.key);
  // A repeat of a restore that worked finds nothing removed. It is answered before the "is it removed" refusal, and only
  // for a user who still holds a removal right here.
  if (!isRemoved(stored)) {
    if (!wasSent(services, send)) return refused("removal");
    const user = await reader.user();
    const stillMay = (["archived", "soft-deleted"] as const).some((kind) => decideAction(user, "delete", removalFacts(stored, kind)).allowed);
    if (!stillMay) return refusedAndLogged(reader, "restoreInteraction", "delete", "interaction", refusal("action_not_allowed"), id);
    return { kind: "ok", body: { id, version: String(stored.version) } };
  }
  // The stored `removal` is in the facts, so F-006 asks for the right of the kind that removed it.
  const decision = decideAction(await reader.user(), "delete", factsOf("interaction", stored));
  if (!decision.allowed) return refusedAndLogged(reader, "restoreInteraction", "delete", "interaction", decision, id);

  return once(services, { claims: call.claims, route: routeOf(call) }, key.key, async () => {
    noteSent(services, send);
    const written = await withChangeLogged(reader.request, {
      operation: "restoreInteraction", action: "delete", storeTable: storeTableOf("interaction"), id,
      call: () => reader.request.store.restoreRecord?.("interaction", id, versionOf(call) ?? String(stored.version))
        ?? Promise.resolve(createFailureResult({ operation: "restoreRecord", category: "unavailable", durationMilliseconds: 0, retryCount: 0 })),
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    return { kind: "ok", body: { id, version: written.value.version } };
  });
}

/**
 * DELETE /interactions/{id}: always refused. No role may hard delete an interaction (BRU-10); removing one is
 * `removeInteraction`. The door decides nothing and changes nothing, but the refusal is logged like any other (AM-13).
 */
export async function refuseHardDeleteDoor(services: RegisterDoorServices, call: InteractionWriteCall): Promise<RegisterDoorOutcome> {
  const idRefusal = checkedId(call);
  if (idRefusal) return idRefusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  // The reason (never_deleted) is for the log; F-006's nearest reason is that the action is not allowed to anyone.
  return refusedAndLogged(reader, "refuseHardDelete", "delete", "interaction", refusal("action_not_allowed"), call.id!.toLowerCase());
}
