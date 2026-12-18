// F-022 T030 (FR-001, FR-002, FR-003, FR-008, FR-009, FR-020, FR-024, FR-025, FR-033; contracts/issues-positions-bff.openapi.yaml): creating
// and changing an issue and linking to it. The steps every change shares, in the order F-014's write doors take them:
//   1 check the headers and body, before the store is asked anything;
//   2 decide as the signed-in user with F-006 (a refusal is logged; an issue they may not open is 404);
//   3 serve once per Idempotency-Key, so a repeat is decided again and then given the kept reply;
//   4 check the version sent (If-Match), then the issue's own rules, then log and write;
//   5 read the issue again and answer its page.
// No door deletes anything (FR-009): nothing here, and no route, removes an issue, a link or a relation.
import type { ChangeSetWrite, RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { decideAction, refusal } from "../../../../packages/access-model";
import { canberraDateOf } from "../../../../packages/commitment-rules";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, hiddenFieldsOf, storeTableOf } from "../access/record-facts";
import { checkPersonLink } from "../commitments/commitment-links";
import { issueChangeOf, linkRequestOf, newIssueOf, type LinkRequest, type NewIssue } from "../issues/issue-write-input";
import { ISSUE_PAGE_FIELDS, type NotLinked } from "../issues/issue-views";
import { positionLinkOf } from "../issues/position-link";
import type { RegisterReader } from "../register/register-reads";
import {
  ok, refused, refusedFor, targetNotFound, unavailable, UUID,
  type IssueDoorCall, type IssueDoorOutcome, type IssueDoorServices,
} from "./issue-door-call";
import { getIssueDoor } from "./issue-doors";
import { idFromKey, type Send } from "./interaction-retries";
import { decideOnStored, keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged, versionOf } from "./register-write-doors";

/** The most writes one change set of an issue holds; the contract takes 60, and a create stays well inside it (several sets, FR-008). */
const SET_SIZE = 10;
const clockOf = (services: IssueDoorServices) => (services.now ?? (() => new Date()))();
const sendOf = (call: IssueDoorCall, key: string): Send => ({ claims: call.claims, operation: call.route.operation, id: call.route.id?.toLowerCase(), key });

/** The fields of a new link to an issue. No scope or level is sent: the store takes them from both ends (RS-03). */
const issueLinkFields = (issueId: string, person: string, role: string, linkDate: string): RecordFields =>
  ({ person, artefact: `issue:${issueId}`, role, linkType: "mentioned", roleSource: "user", linkDate });

/** The issue's page as it now stands. A change that cannot be read back is "could not confirm", never "not saved". */
async function pageAfter(services: IssueDoorServices, call: IssueDoorCall, id: string, status?: 201): Promise<IssueDoorOutcome> {
  const read = await getIssueDoor(services, { ...call, route: { operation: call.route.operation, id }, query: new URLSearchParams(), body: undefined });
  if (read.kind !== "ok") return problem("outcome_unknown");
  return ok(read.body, status);
}

/** One write alone is not a change set (the store takes 2 to 60), so it is sent as the single create or update it is. */
export function sendWrites(reader: RegisterReader, writes: ChangeSetWrite[]): Promise<ConnectorResult<unknown>> {
  if (writes.length > 1) return reader.applyChangeSet(writes);
  const [only] = writes;
  if (only.action === "create") return reader.request.store.createRecord(only.table, only.fields, only.id);
  if (only.action === "update") return reader.request.store.updateRecord(only.table, only.id, only.version, only.changes);
  throw new Error("issue-write-not-a-record-write");
}

/** Whether the body writes a text field the user's settings hide from them (F-006 FR-003): refused as an action not allowed. */
const writesHiddenDescription = (hidden: readonly string[], body: unknown): boolean => typeof body === "object" && body !== null && "description" in body && hidden.includes("description");

async function categoryProblem(reader: RegisterReader, category: string | null | undefined): Promise<IssueDoorOutcome | undefined> {
  if (typeof category !== "string") return undefined;
  const read = await reader.readOne("category", category, ["name"]);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  return read.value === undefined ? refused("category") : undefined;
}

/** A person link's target, read as the user, and its role: a hidden person and a missing one are one body (FS-ACC-04). */
export async function personProblem(reader: RegisterReader, link: Extract<LinkRequest, { kind: "person" }>, field: string): Promise<IssueDoorOutcome | undefined> {
  const checked = await checkPersonLink(reader, link.person, link.role);
  if ("failure" in checked) return problemOfWrite(reader, checked.failure);
  if (!("refusal" in checked)) return undefined;
  if (checked.refusal === "wrong_side_role") return refusedFor("role_side_mismatch");
  return checked.refusal === "retired_value" ? refused("role") : targetNotFound(field);
}

async function interactionProblem(reader: RegisterReader, interaction: string, field: string): Promise<IssueDoorOutcome | undefined> {
  const read = await reader.readOne("interaction", interaction, ["removal"]);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  const removed = read.value?.removal === "archived" || read.value?.removal === "soft-deleted";
  return read.value === undefined || removed ? targetNotFound(field) : undefined;
}

// ----- createIssue -----

interface Chunk { writes: ChangeSetWrite[]; people: Array<{ person: string; role: string }> }

/**
 * Everything checked, nothing written yet: the category, each interaction, each position and each person, as the user (one refused
 * link refuses the whole create). Then the writes, in change sets of at most ten: the first holds the issue, its interaction and
 * position writes (at most eight) and as many people as fit; each later one holds people only.
 */
async function buildCreate(
  services: IssueDoorServices, reader: RegisterReader, call: IssueDoorCall, input: NewIssue, scope: string, send: Send,
): Promise<{ id: string; chunks: Chunk[] } | IssueDoorOutcome> {
  const operation = call.route.operation;
  const user = await reader.user();
  const id = idFromKey(send, "issue");
  const category = await categoryProblem(reader, input.category);
  if (category) return category;
  const interactions = [...new Set([...(input.fromInteraction === undefined ? [] : [input.fromInteraction]), ...input.links.flatMap((link) => (link.kind === "interaction" ? [link.interaction] : []))])];
  for (const interaction of interactions) {
    const refusedInteraction = await interactionProblem(reader, interaction, interaction === input.fromInteraction ? "fromInteraction" : "links");
    if (refusedInteraction) return refusedInteraction;
  }
  const positionWrites: ChangeSetWrite[] = [];
  for (const link of input.links.filter((candidate): candidate is Extract<LinkRequest, { kind: "position" }> => candidate.kind === "position")) {
    const positioned = await positionLinkOf(reader, operation, link.position, id, "links");
    if ("outcome" in positioned) return positioned.outcome;
    if (positioned.write) positionWrites.push(positioned.write);
  }
  const people = [...new Map(input.links.flatMap((link) => (link.kind === "person" ? [[`${link.person} ${link.role}`, link] as const] : []))).values()];
  for (const link of people) {
    const refusedPerson = await personProblem(reader, link, "links");
    if (refusedPerson) return refusedPerson;
  }

  const today = canberraDateOf(clockOf(services));
  const issue: ChangeSetWrite = {
    action: "create", table: "issue", id,
    fields: {
      title: input.title, issueType: input.issueType, stateOfPlay: input.stateOfPlay, status: "open", scope, sensitivity: input.sensitivity, responsiblePerson: user.hubUserId,
      ...(input.description === undefined ? {} : { description: input.description }), ...(input.category === undefined ? {} : { category: input.category }),
    },
  };
  const relations = interactions.map((interaction): ChangeSetWrite => ({ action: "create", table: "issue-interaction", id: idFromKey(send, `relation ${interaction}`), fields: { issue: id, interaction } }));
  const personWrites = people.map((link): ChangeSetWrite => ({ action: "create", table: "link", id: idFromKey(send, `link ${link.person} ${link.role}`), fields: issueLinkFields(id, link.person, link.role, today) }));
  const first: Chunk = { writes: [issue, ...relations, ...positionWrites], people: [] };
  const room = SET_SIZE - first.writes.length;
  first.writes.push(...personWrites.slice(0, room));
  first.people.push(...people.slice(0, room));
  const chunks = [first];
  for (let start = room; start < people.length; start += SET_SIZE) {
    chunks.push({ writes: personWrites.slice(start, start + SET_SIZE), people: people.slice(start, start + SET_SIZE) });
  }
  return { id, chunks };
}

/**
 * Sends the sets one after another. The first makes the issue: if it fails nothing exists and the reply is the failure. If a later
 * one fails the issue exists, no further set is sent, and the people of that set and the rest are `notLinked` (`not_confirmed` after a
 * time-out, because the store may have kept them). Linking them again is a linkToIssue, which makes no duplicate.
 */
async function applyChunks(reader: RegisterReader, operation: string, id: string, chunks: Chunk[]): Promise<{ notLinked: NotLinked[] } | IssueDoorOutcome> {
  const storeTable = storeTableOf("issue");
  const made = await withChangeLogged(reader.request, { operation, action: "create", storeTable, id: undefined, call: () => sendWrites(reader, chunks[0].writes), newIdOf: () => id });
  if (made.status === "failure") return problemOfWrite(reader, made);
  const notLinked: NotLinked[] = [];
  let failed: NotLinked["outcome"] | undefined;
  for (const chunk of chunks.slice(1)) {
    if (failed === undefined) {
      const written = await withChangeLogged(reader.request, { operation, action: "edit", storeTable, id, call: () => sendWrites(reader, chunk.writes) });
      if (written.status === "failure") failed = written.error.category === "timeout" ? "not_confirmed" : "not_saved";
    }
    if (failed !== undefined) notLinked.push(...chunk.people.map((entry) => ({ person: entry.person, role: entry.role, outcome: failed! })));
  }
  return { notLinked };
}

/** POST /api/v1/issues */
export async function createIssueDoor(services: IssueDoorServices, call: IssueDoorCall): Promise<IssueDoorOutcome> {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const input = newIssueOf(call.body);
  if (!input.ok) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  // No scope given means the caller's only one; a caller in two must say which (the contract's 400 naming scope).
  const scope = input.value.scope ?? (user.scopes.length === 1 ? user.scopes[0] : undefined);
  if (scope === undefined) return refused("scope");
  const decision = decideAction(user, "create", factsOf("issue", { scope, sensitivity: input.value.sensitivity, responsiblePerson: user.hubUserId }));
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, "create", "issue", decision);
  if (writesHiddenDescription(hiddenFieldsOf(user, "issue"), call.body)) return refusedAndLogged(reader, call.route.operation, "create", "issue", refusal("action_not_allowed"));
  const send = sendOf(call, idempotency.key);
  return once(services, call, idempotency.key, async () => {
    // An earlier send of this key may have made the issue and lost its reply: it is then the answer.
    const earlier = await reader.request.store.readRecord("issue", idFromKey(send, "issue"), ["status"]);
    if (earlier.status === "success") return pageAfter(services, call, idFromKey(send, "issue"), 201);
    if (earlier.error.category !== "not_found") return problemOfWrite(reader, earlier);
    const built = await buildCreate(services, reader, call, input.value, scope, send);
    if (!("chunks" in built)) return built;
    const applied = await applyChunks(reader, call.route.operation, built.id, built.chunks);
    if (!("notLinked" in applied)) return applied;
    const page = await pageAfter(services, call, built.id, 201);
    return page.kind === "ok" && applied.notLinked.length > 0 ? { ...page, body: { ...(page.body as object), notLinked: applied.notLinked } } : page;
  });
}

// ----- updateIssue and linkToIssue: a change to a stored issue -----

interface StoredIssue { reader: RegisterReader; row: StoredRecord; id: string; send: Send }

/** The path id, and no query string: a change takes none. */
function checkedTarget(call: IssueDoorCall): IssueDoorOutcome | undefined {
  if (call.route.id === undefined || !UUID.test(call.route.id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

/** Steps 1 to 4 around `change`. A stale version is 412 before any rule of the issue is applied (only for `needsVersion`). */
async function changeStoredIssue(
  services: IssueDoorServices, call: IssueDoorCall, needsVersion: boolean, change: (stored: StoredIssue) => Promise<IssueDoorOutcome>,
): Promise<IssueDoorOutcome> {
  const target = checkedTarget(call);
  if (target) return target;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const version = versionOf(call);
  if (needsVersion && version === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.route.id as string;
  const stored = await decideOnStored(reader, call.route.operation, "edit", "issue", id, ISSUE_PAGE_FIELDS);
  if ("refusal" in stored) return stored.refusal;
  const decided = { reader, row: stored.row, id, send: sendOf(call, idempotency.key) };
  return once(services, call, idempotency.key, async () => (needsVersion && String(stored.row.version) !== version ? problem("conflict") : change(decided)));
}

/** PATCH /api/v1/issues/{id}: fields, and the status (close, reopen). The owner never changes here (FS-DM-08). */
export async function updateIssueDoor(services: IssueDoorServices, call: IssueDoorCall): Promise<IssueDoorOutcome> {
  const input = issueChangeOf(call.body);
  if (!input.ok) return refused(input.field);
  return changeStoredIssue(services, call, true, async ({ reader, row, id }) => {
    if (writesHiddenDescription(hiddenFieldsOf(await reader.user(), "issue"), call.body)) return refusedAndLogged(reader, call.route.operation, "edit", "issue", refusal("action_not_allowed"), id);
    const category = await categoryProblem(reader, input.value.category);
    if (category) return category;
    // The stored column is text, so a cleared description is kept empty and the page reads an empty text back as null.
    const changes: RecordFields = { ...input.value, ...(input.value.description === null ? { description: "" } : {}) };
    const written = await withChangeLogged<unknown>(reader.request, {
      operation: call.route.operation, action: "edit", storeTable: storeTableOf("issue"), id, call: () => sendWrites(reader, [{ action: "update", table: "issue", id, version: String(row.version), changes }]),
    });
    return written.status === "success" ? pageAfter(services, call, id) : problemOfWrite(reader, written);
  });
}

/** POST /api/v1/issues/{id}/links: a person with one role, an interaction, or a position (its open Draft proposes this issue). */
export async function linkToIssueDoor(services: IssueDoorServices, call: IssueDoorCall): Promise<IssueDoorOutcome> {
  const input = linkRequestOf(call.body, { whole: "body", person: "person", interaction: "interaction", position: "position" });
  if (!input.ok) return refused(input.field);
  const link = input.value;
  return changeStoredIssue(services, call, false, async ({ reader, id, send }) => {
    const storeTable = storeTableOf("issue");
    let write: ChangeSetWrite | undefined;
    if (link.kind === "person") {
      const refusedPerson = await personProblem(reader, link, "person");
      if (refusedPerson) return refusedPerson;
      const existing = await reader.listAll("link", { where: { artefact: id }, fields: ["person", "role"] });
      if (!existing.ok) return problemOfWrite(reader, existing.failure);
      if (!existing.value.rows.some((row) => row.person === link.person && row.role === link.role)) {
        write = { action: "create", table: "link", id: idFromKey(send, `link ${link.person} ${link.role}`), fields: issueLinkFields(id, link.person, link.role, canberraDateOf(clockOf(services))) };
      }
    } else if (link.kind === "interaction") {
      const refusedInteraction = await interactionProblem(reader, link.interaction, "interaction");
      if (refusedInteraction) return refusedInteraction;
      const existing = await reader.listAll("issue-interaction", { where: { issue: id }, fields: ["interaction"] });
      if (!existing.ok) return problemOfWrite(reader, existing.failure);
      if (!existing.value.rows.some((row) => row.interaction === link.interaction)) {
        write = { action: "create", table: "issue-interaction", id: idFromKey(send, `relation ${link.interaction}`), fields: { issue: id, interaction: link.interaction } };
      }
    } else {
      const positioned = await positionLinkOf(reader, call.route.operation, link.position, id, "position");
      if ("outcome" in positioned) return positioned.outcome;
      write = positioned.write;
    }
    // Something already linked changes nothing and is 200 (contract linkToIssue).
    if (write === undefined) return pageAfter(services, call, id);
    const written = await withChangeLogged<unknown>(reader.request, {
      operation: call.route.operation, action: "edit", storeTable: write.action === "update" ? storeTableOf(write.table) : storeTable, id: write.action === "update" ? write.id : id, call: () => sendWrites(reader, [write!]),
    });
    return written.status === "success" ? pageAfter(services, call, id) : problemOfWrite(reader, written);
  });
}
