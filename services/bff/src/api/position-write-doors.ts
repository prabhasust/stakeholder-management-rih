// F-022 T043 (FR-010, FR-011, FR-020, FR-022, FR-024, FR-033; contracts/issues-positions-bff.openapi.yaml): creating a position and the plain
// changes to one: the review date, a person link, the owner, a new version and a change to a Draft. The steps every change shares, in the
// order the issue doors take them:
//   1 check the headers and body, before the store is asked anything;
//   2 read the position as the signed-in user (one they may not open is 404), decide `edit` with F-006 (a refusal is logged, 403);
//   3 refuse a change the caller cannot see an open version of (409 change_in_progress, discardPossible for an S&E Lead);
//   4 serve once per Idempotency-Key; check the version sent (If-Match), then the position's own rules, then log and write;
//   5 read the position again and answer its page.
// Title, type, issue, status, approver and current approved version are never written here: only a version, an approval or a store action
// changes them (data-model section 2.2). The lifecycle changes are in position-version-doors.ts and position-approver-doors.ts.
import type { ChangeSetWrite, RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, refusal, type UserAccess } from "../../../../packages/access-model";
import { canberraDateOf } from "../../../../packages/commitment-rules";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { accessOfNamedUser, mayOpen } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import { newVersionKind } from "../positions/lifecycle";
import { POSITION_FIELDS, VERSION_FIELDS } from "../positions/position-views";
import {
  newPositionOf, personLinkOf, reviewDateOf, versionContentOf, type VersionContent,
} from "../positions/position-write-input";
import { idFromKey, type Send } from "./interaction-retries";
import { personProblem, sendWrites } from "./issue-write-doors";
import {
  notFound, ok, refused, refusedWith, targetNotFound, unavailable, UUID,
  type PositionDoorCall, type PositionDoorOutcome, type PositionDoorServices,
} from "./position-door-call";
import { getPositionDoor } from "./position-doors";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged, versionOf } from "./register-write-doors";

const clockOf = (services: PositionDoorServices) => (services.now ?? (() => new Date()))();
const sendOf = (call: PositionDoorCall, key: string): Send => ({ claims: call.claims, operation: call.route.operation, id: call.route.id?.toLowerCase(), key });
const isOpen = (version: StoredRecord) => version.status === "draft" || version.status === "in-review";

/** The position's page as it now stands. A change that cannot be read back is "could not confirm", never "not saved". */
export async function pageAfter(services: PositionDoorServices, call: PositionDoorCall, id: string, status?: 201): Promise<PositionDoorOutcome> {
  const read = await getPositionDoor(services, { ...call, route: { operation: "getPosition", id }, query: new URLSearchParams(), body: undefined });
  return read.kind === "ok" ? ok(read.body, status) : problem("outcome_unknown");
}

/** One position the caller may change, as the steps above leave it. */
export interface StoredPosition {
  reader: RegisterReader; user: UserAccess; row: StoredRecord; versions: StoredRecord[]; id: string; send: Send; ifMatch: string | undefined;
}

/** The path id, and no query string: a change takes none. */
function checkedTarget(call: PositionDoorCall): PositionDoorOutcome | undefined {
  if (call.route.id === undefined || !UUID.test(call.route.id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

/**
 * An open version the caller cannot see blocks every change but the owner-less ones: the reply says only that a change is in progress, and
 * offers the blind discard (`discardPossible`) to an S&E Lead who may use it (FR-033, FR-034). Nothing of the version is said.
 */
async function changeInProgress(stored: StoredPosition, operation: string): Promise<PositionDoorOutcome | undefined> {
  if (stored.versions.some(isOpen)) return undefined;
  const state = await stored.reader.openVersionState(stored.id);
  if (state.status === "failure") return problemOfWrite(stored.reader, state);
  if (!state.value.open || state.value.visibleToCaller) return undefined;
  const logged = await refusedAndLogged(stored.reader, operation, "edit", "position", refusal("change_in_progress"), stored.id);
  return logged.kind === "problem" && logged.problem.kind === "log_unavailable" ? logged : refusedWith("change_in_progress", state.value.canDiscardUnseen);
}

/**
 * A 409 the backend gives before any write (a version already open, a locked version, a retired position) is logged as a `refused`
 * entry of the door's action, naming the record asked for (data-model section 1.7). The entry holds only the receipt, so the reason
 * the log decision names is the general one; the reply keeps its own reason word.
 */
async function conflictRefused(stored: StoredPosition, operation: string, action: "create" | "edit", reason: string, table: "position" | "position-version" = "position", id: string = stored.id): Promise<PositionDoorOutcome> {
  const logged = await refusedAndLogged(stored.reader, operation, action, table, refusal("action_not_allowed"), id);
  return logged.kind === "problem" && logged.problem.kind === "log_unavailable" ? logged : refusedWith(reason);
}

interface ChangeRules {
  /** Whether the If-Match header is required (the position row's version is then compared). */
  needsVersion: boolean;
  /** A check made before the role decision, for what makes the target "not there" to this caller (a version outside their audience). */
  beforeDecision?: (stored: StoredPosition) => PositionDoorOutcome | undefined;
  /** Skip the open-version block: the change is made on the open version itself, by its audience. */
  onOpenVersion?: boolean;
}

/** Steps 1 to 4 around `change`. */
export async function changeStoredPosition(
  services: PositionDoorServices, call: PositionDoorCall, rules: ChangeRules, change: (stored: StoredPosition) => Promise<PositionDoorOutcome>,
): Promise<PositionDoorOutcome> {
  const target = checkedTarget(call);
  if (target) return target;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const ifMatch = versionOf(call);
  if (rules.needsVersion && ifMatch === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const id = (call.route.id as string).toLowerCase();
  const position = await reader.readOne("position", id, POSITION_FIELDS);
  if (!position.ok) return problemOfWrite(reader, position.failure);
  if (position.value === undefined) return notFound;
  const versions = await reader.listIn("position-version", "position", [id], { fields: VERSION_FIELDS });
  if (!versions.ok) return problemOfWrite(reader, versions.failure);
  const stored: StoredPosition = { reader, user, row: position.value, versions: versions.value, id, send: sendOf(call, idempotency.key), ifMatch };
  const notThere = rules.beforeDecision?.(stored);
  if (notThere) return notThere;
  const decision = decideAction(user, "edit", factsOf("position", stored.row));
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, "edit", "position", decision, id);
  const blocked = rules.onOpenVersion ? undefined : await changeInProgress(stored, call.route.operation);
  if (blocked) return blocked;
  return once(services, call, idempotency.key, async () => (rules.needsVersion && String(stored.row.version) !== ifMatch ? problem("conflict") : change(stored)));
}

/**
 * One write, logged as a change to the position (the store's own entry holds the detail). A change to a Draft's content is logged
 * against the version, as data-model section 1.7 says; a link or a review date names the position.
 */
async function writeLogged(stored: StoredPosition, operation: string, write: ChangeSetWrite): Promise<PositionDoorOutcome | undefined> {
  const onVersion = "table" in write && write.table === "position-version";
  const written = await withChangeLogged<unknown>(stored.reader.request, {
    operation, action: "edit", storeTable: storeTableOf(onVersion ? "position-version" : "position"), id: onVersion ? write.id : stored.id,
    call: () => sendWrites(stored.reader, [write]),
  });
  return written.status === "success" ? undefined : problemOfWrite(stored.reader, written);
}

// ----- createPosition -----

/** POST /api/v1/positions: the position (never approved) and its version 1 (a Draft), in one change set. The store sets status, audience and authors. */
export async function createPositionDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const input = newPositionOf(call.body);
  if (!input.ok) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const scope = input.value.scope ?? (user.scopes.length === 1 ? user.scopes[0] : undefined);
  if (scope === undefined) return refused("scope");
  const decision = decideAction(user, "create", factsOf("position", { scope, sensitivity: input.value.sensitivity, responsiblePerson: user.hubUserId }));
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, "create", "position", decision);
  const send = sendOf(call, idempotency.key);
  const positionId = idFromKey(send, "position");
  return once(services, call, idempotency.key, async () => {
    // An earlier send of this key may have made the position and lost its reply: it is then the answer.
    const earlier = await reader.request.store.readRecord("position", positionId, ["status"]);
    if (earlier.status === "success") return pageAfter(services, call, positionId, 201);
    if (earlier.error.category !== "not_found") return problemOfWrite(reader, earlier);
    if (input.value.issue !== undefined) {
      const issue = await reader.readOne("issue", input.value.issue, ["title"]);
      if (!issue.ok) return problemOfWrite(reader, issue.failure);
      if (issue.value === undefined) return targetNotFound("issue");
    }
    const { title, positionType, wording, sensitivity, issue } = input.value;
    const writes: ChangeSetWrite[] = [
      { action: "create", table: "position", id: positionId, fields: { title, positionType, scope, sensitivity, responsiblePerson: user.hubUserId } },
      {
        action: "create", table: "position-version", id: idFromKey(send, "version"),
        fields: { position: positionId, versionNumber: 1, body: wording, proposedTitle: title, proposedType: positionType, status: "draft", ...(issue === undefined ? {} : { proposedIssue: issue }) },
      },
    ];
    const made = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: "create", storeTable: storeTableOf("position"), id: undefined, call: () => reader.applyChangeSet(writes), newIdOf: () => positionId,
    });
    return made.status === "failure" ? problemOfWrite(reader, made) : pageAfter(services, call, positionId, 201);
  });
}

// ----- updatePosition, linkPersonToPosition, changePositionOwner -----

/** PATCH /api/v1/positions/{id}: the next review date only. */
export async function updatePositionDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const input = reviewDateOf(call.body);
  if (!input.ok) return refused(input.field);
  return changeStoredPosition(services, call, { needsVersion: true }, async (stored) => {
    const failed = await writeLogged(stored, call.route.operation, { action: "update", table: "position", id: stored.id, version: String(stored.row.version), changes: input.value });
    return failed ?? pageAfter(services, call, stored.id);
  });
}

/** POST /api/v1/positions/{id}/links: a person with one role. A link already there changes nothing and is 200. */
export async function linkPersonToPositionDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const input = personLinkOf(call.body);
  if (!input.ok) return refused(input.field);
  const link = input.value;
  return changeStoredPosition(services, call, { needsVersion: false }, async (stored) => {
    const refusedPerson = await personProblem(stored.reader, { kind: "person", ...link }, "person");
    if (refusedPerson) return refusedPerson;
    const existing = await stored.reader.listAll("link", { where: { artefact: stored.id }, fields: ["person", "role"] });
    if (!existing.ok) return problemOfWrite(stored.reader, existing.failure);
    if (existing.value.rows.some((row) => row.person === link.person && row.role === link.role)) return pageAfter(services, call, stored.id);
    const fields: RecordFields = { person: link.person, artefact: `position:${stored.id}`, role: link.role, linkType: "mentioned", roleSource: "user", linkDate: canberraDateOf(clockOf(services)) };
    const failed = await writeLogged(stored, call.route.operation, { action: "create", table: "link", id: idFromKey(stored.send, `link ${link.person} ${link.role}`), fields });
    return failed ?? pageAfter(services, call, stored.id);
  });
}

/** PUT /api/v1/positions/{id}/owner: only while no version is open; the new owner must be able to open the position (400 naming owner). */
export async function changePositionOwnerDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const body = call.body as { owner?: unknown } | undefined;
  if (typeof body !== "object" || body === null || Array.isArray(body) || Object.keys(body).some((name) => name !== "owner") || typeof body.owner !== "string" || !UUID.test(body.owner)) {
    return refused(typeof body === "object" && body !== null && !Array.isArray(body) && Object.keys(body).some((name) => name !== "owner") ? Object.keys(body).find((name) => name !== "owner")! : "owner");
  }
  const owner = body.owner.toLowerCase();
  return changeStoredPosition(services, call, { needsVersion: true }, async (stored) => {
    if (stored.versions.some(isOpen)) return conflictRefused(stored, call.route.operation, "edit", "version_open");
    if (services.groupsOfNamedUser === undefined) return unavailable;
    const named = accessOfNamedUser(services.groupsOfNamedUser, stored.reader.request.settings, owner);
    if (!mayOpen(named, factsOf("position", stored.row))) return targetNotFound("owner");
    const failed = await writeLogged(stored, call.route.operation, { action: "update", table: "position", id: stored.id, version: String(stored.row.version), changes: { responsiblePerson: owner } });
    return failed ?? pageAfter(services, call, stored.id);
  });
}

// ----- createPositionVersion, updatePositionVersion -----

/** The content a new Draft starts with: the current approved version's, then whatever the body changes. */
function startingContent(stored: StoredPosition, kind: "from-approved" | "blank", sent: VersionContent): { body: string; title: string; type: string; issue: string | null } | { missing: string } {
  const approved = stored.versions.find((version) => version.id === stored.row.currentApprovedVersion);
  const base = kind === "from-approved" && approved !== undefined
    ? { body: String(approved.body ?? ""), title: String(approved.proposedTitle ?? stored.row.title), type: String(approved.proposedType ?? stored.row.positionType), issue: (approved.proposedIssue as string | null | undefined) ?? (stored.row.issue as string | null | undefined) ?? null }
    : undefined;
  const title = sent.title ?? base?.title;
  const type = sent.positionType ?? base?.type;
  const body = sent.wording ?? base?.body;
  // A blank restart copies nothing from a discarded version, so title, type and wording must all be sent (DEC-F022-13).
  if (title === undefined) return { missing: "title" };
  if (type === undefined) return { missing: "positionType" };
  if (body === undefined) return { missing: "wording" };
  return { body, title, type, issue: sent.issue === undefined ? base?.issue ?? null : sent.issue };
}

/** POST /api/v1/positions/{id}/versions */
export async function createPositionVersionDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const input = versionContentOf(call.body, true);
  if (!input.ok) return refused(input.field);
  return changeStoredPosition(services, call, { needsVersion: true }, async (stored) => {
    if (stored.row.status === "retired") return conflictRefused(stored, call.route.operation, "create", "retired");
    if (stored.versions.some(isOpen)) return conflictRefused(stored, call.route.operation, "create", "version_open");
    const approvedCount = stored.versions.filter((version) => version.status === "approved").length;
    // A never-approved position with no open version has only discarded versions (the store hides them): the owner starts it again, blank.
    const kind = newVersionKind(stored.row.status, false, stored.row.status === "never-approved");
    if (kind === undefined) return conflictRefused(stored, call.route.operation, "create", "not_allowed");
    const content = startingContent(stored, kind, input.value);
    if ("missing" in content) return refused(content.missing);
    if (content.issue !== null) {
      const issue = await stored.reader.readOne("issue", content.issue, ["title"]);
      if (!issue.ok) return problemOfWrite(stored.reader, issue.failure);
      if (issue.value === undefined) return targetNotFound("issue");
    }
    const fields: RecordFields = {
      position: stored.id, versionNumber: approvedCount + 1, body: content.body, proposedTitle: content.title, proposedType: content.type, status: "draft",
      ...(content.issue === null ? {} : { proposedIssue: content.issue }),
    };
    // A new version is a plain create of the version (data-model section 1.7): the entry names the new version, not the position.
    const versionId = idFromKey(stored.send, "version");
    const made = await withChangeLogged<unknown>(stored.reader.request, {
      operation: call.route.operation, action: "create", storeTable: storeTableOf("position-version"), id: undefined,
      call: () => stored.reader.request.store.createRecord("position-version", fields, versionId), newIdOf: () => versionId,
    });
    return made.status === "success" ? pageAfter(services, call, stored.id, 201) : problemOfWrite(stored.reader, made);
  });
}

/** PATCH /api/v1/positions/{id}/versions/{versionId}: a Draft's wording, title, type or issue, by its owner or an author. If-Match is the version row's. */
export async function updatePositionVersionDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const versionId = call.route.versionId ?? "";
  if (!UUID.test(versionId)) return refused("versionId");
  const input = versionContentOf(call.body, false);
  if (!input.ok) return refused(input.field);
  const target = (stored: StoredPosition) => stored.versions.find((version) => version.id === versionId.toLowerCase());
  return changeStoredPosition(
    services, call,
    { needsVersion: false, onOpenVersion: true, beforeDecision: (stored) => (target(stored) === undefined ? notFound : undefined) },
    async (stored) => {
      const version = target(stored)!;
      const writer = stored.row.responsiblePerson === stored.user.hubUserId || (Array.isArray(version.authors) && version.authors.includes(stored.user.hubUserId));
      if (!writer) return refusedAndLogged(stored.reader, call.route.operation, "edit", "position", refusal("action_not_allowed"), stored.id);
      if (version.status !== "draft") return conflictRefused(stored, call.route.operation, "edit", "version_locked", "position-version", version.id);
      if (stored.ifMatch === undefined) return refused("If-Match");
      if (String(version.version) !== stored.ifMatch) return problem("conflict");
      const { title, positionType, wording, issue } = input.value;
      if (typeof issue === "string") {
        const read = await stored.reader.readOne("issue", issue, ["title"]);
        if (!read.ok) return problemOfWrite(stored.reader, read.failure);
        if (read.value === undefined) return targetNotFound("issue");
      }
      const changes: RecordFields = {
        ...(title === undefined ? {} : { proposedTitle: title }), ...(positionType === undefined ? {} : { proposedType: positionType }),
        ...(wording === undefined ? {} : { body: wording }), ...(issue === undefined ? {} : { proposedIssue: issue }),
      };
      const failed = await writeLogged(stored, call.route.operation, { action: "update", table: "position-version", id: version.id, version: String(version.version), changes });
      return failed ?? pageAfter(services, call, stored.id);
    },
  );
}
