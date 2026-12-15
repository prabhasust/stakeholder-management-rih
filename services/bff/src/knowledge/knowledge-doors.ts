// F-033 T084 to T086 (FR-024 to FR-029; contracts/migration-bff.openapi.yaml): the eight knowledge session doors.
//   GET  /knowledge-sessions                                     listKnowledgeSessions
//   POST /knowledge-sessions                                     createKnowledgeSession       (steward or S&E lead)
//   GET  /knowledge-sessions/{id}                                getKnowledgeSession
//   POST /knowledge-sessions/{id}/step                           changeSessionStep            (held, spot-check, close)
//   POST /knowledge-sessions/{id}/document                       attachSessionDocument        (facilitator; stored through F-007)
//   GET  /knowledge-sessions/{id}/proposals                      listSessionProposals
//   POST /knowledge-sessions/{id}/proposals                      requestSessionProposals      (through the ProposalSource seam)
//   POST /knowledge-sessions/{id}/proposals/{id}/decision        decideSessionProposal        (the participant only)
// Every read is made as the signed-in user, so a session outside their scopes is the same 404 as a missing id (FS-ACC-04). A session is
// opened by its facilitator, its participant, and a steward or S&E lead of its scope. A refusal is logged, and so is every change,
// before it is made. A change takes an Idempotency-Key and is served once. Nothing here sends an invitation or touches a calendar or mail.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { createSuccessResult } from "../../../../connectors/shared/result";
import { decideAction, refusal } from "../../../../packages/access-model";
import type { SensitivityLevel } from "../../../../packages/security-domain/src/ports";
import { refuse } from "../access/access-logging-steps";
import { factsOf, hiddenFieldsOf, storeTableOf } from "../access/record-facts";
import type { AreaDoor, AreaDoorServices } from "../api/area-doors";
import { isOutcome, nextCursorOf, noQuery, pageSizeOf, startOf } from "../api/area-paging";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { clock, keyOf, once, problem, problemOfWrite, readyReader, refused, unavailable, versionOf } from "../api/register-write-doors";
import { storeWithLabelPacing } from "../documents/label-pacing";
import { withMigrationChangeRecorded, type MigrationRecording } from "../migration/audit";
import type { RegisterReader } from "../register/register-reads";
import { hubUserNamesOf } from "../register/register-facts";
import { checkedDecision, decideProposalStep } from "./decide";
import { boundProposalSource } from "./proposal-source";
import { linkToOf, MOST_PROPOSALS_PER_REQUEST, PROPOSAL_FIELDS, proposalView, proposalWrites } from "./proposals";
import {
  checkedDocument, checkedSessionCreate, checkedStep, documentIdOf, hasDocument, isFacilitator, isParticipant, mayOpenSession, SESSION_FIELDS,
  sessionView, stepConflict, type SessionViewer,
} from "./sessions";
import { randomUUID } from "node:crypto";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION_PAGES = 10;
const PROPOSAL_PAGES = 3;
/** Canberra keeps Sydney's time; `en-CA` writes a date as YYYY-MM-DD. */
const CANBERRA_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" });
/** F-007 takes seven document types; a transcript is kept as notes. ASSUMPTION: `briefing-note`. */
const TRANSCRIPT_DOCUMENT_TYPE = "briefing-note";

const conflict = (detail: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "conflict", detail } });
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const recordingOf = (services: AreaDoorServices, reader: RegisterReader): MigrationRecording => ({ reader, securityEvents: services.securityEvents, now: clock(services) });

/** What the rules of a session ask of the user: may they plan in this scope and level, and may they record the spot-check. */
async function viewerOf(reader: RegisterReader, session: StoredRecord): Promise<SessionViewer> {
  const user = await reader.user();
  const facts = factsOf("knowledge-session", { scope: text(session.scope), sensitivity: text(session.sensitivity), responsiblePerson: user.hubUserId });
  return { hubUserId: user.hubUserId, mayPlan: decideAction(user, "create", facts).allowed, maySpotCheck: decideAction(user, "approve", facts).allowed };
}

/** A refusal of a user who may open the session but not do this: logged, then 403 (a log that is down is told as such). */
async function forbidden(reader: RegisterReader, operation: string, sessionId: string): Promise<RegisterDoorOutcome> {
  const logged = await refuse(reader.request, operation, "create", storeTableOf("knowledge-session"), refusal("action_not_allowed"), sessionId);
  return logged.error.category === "log_unavailable" ? problem("log_unavailable") : problem("not_allowed");
}

/** A 409 for a session that is not in the state the step needs; written to the access log first. */
async function refusedConflict(reader: RegisterReader, operation: string, sessionId: string, detail: string): Promise<RegisterDoorOutcome> {
  const logged = await refuse(reader.request, operation, "create", storeTableOf("knowledge-session"), refusal("action_not_allowed"), sessionId);
  return logged.error.category === "log_unavailable" ? problem("log_unavailable") : conflict(detail);
}

/** One session the user may open, with what the rules ask about them; or the 404 (a malformed, a hidden and a missing id are alike). */
async function openSession(reader: RegisterReader, id: string | undefined): Promise<{ refusal: RegisterDoorOutcome } | { session: StoredRecord; viewer: SessionViewer }> {
  if (id === undefined || !UUID.test(id)) return { refusal: problem("not_found") };
  const read = await reader.readOne("knowledge-session", id, SESSION_FIELDS);
  if (!read.ok) return { refusal: problemOfWrite(reader, read.failure) };
  if (read.value === undefined) return { refusal: problem("not_found") };
  const viewer = await viewerOf(reader, read.value);
  return mayOpenSession(read.value, viewer) ? { session: read.value, viewer } : { refusal: problem("not_found") };
}

/** The names of the people a set of sessions names. */
async function namesFor(reader: RegisterReader, sessions: readonly StoredRecord[]) {
  const ids = sessions.flatMap((session) => [session.participant, session.facilitator, session.spotCheckBy]).filter((id): id is string => typeof id === "string" && id !== "");
  return hubUserNamesOf(reader, [...new Set(ids)]);
}

// ------------------------------------------------------------------------------------------------------------ sessions

const listKnowledgeSessions: AreaDoor = async (services, call) => {
  for (const parameter of call.query.keys()) if (!["pageSize", "cursor"].includes(parameter)) return refused(parameter.slice(0, 60));
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const pageSize = await pageSizeOf(reader, call);
  if (isOutcome(pageSize)) return pageSize;
  const bound = { operation: "listKnowledgeSessions", pageSize };
  const start = startOf(services, call, bound);
  if (isOutcome(start)) return start;
  const read = await reader.listAll("knowledge-session", { fields: SESSION_FIELDS }, SESSION_PAGES);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  const visible: Array<{ session: StoredRecord; viewer: SessionViewer }> = [];
  for (const session of read.value.rows) {
    const viewer = await viewerOf(reader, session);
    if (mayOpenSession(session, viewer)) visible.push({ session, viewer });
  }
  // Newest planned date first; the id breaks a tie so a page never repeats a session.
  visible.sort((first, second) => text(second.session.date).localeCompare(text(first.session.date)) || (first.session.id < second.session.id ? -1 : 1));
  const page = visible.slice(start, start + pageSize);
  const names = await namesFor(reader, page.map(({ session }) => session));
  if (!names.ok) return problemOfWrite(reader, names.failure);
  const nextCursor = nextCursorOf(services, start + pageSize, visible.length, bound);
  return { kind: "ok", body: { sessions: page.map(({ session, viewer }) => sessionView(session, names.value, viewer)), ...(nextCursor ? { nextCursor } : {}) } };
};

const getKnowledgeSession: AreaDoor = async (services, call) => {
  const query = noQuery(call);
  if (query) return query;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const opened = await openSession(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const names = await namesFor(reader, [opened.session]);
  if (!names.ok) return problemOfWrite(reader, names.failure);
  return { kind: "ok", body: sessionView(opened.session, names.value, opened.viewer) };
};

/** Whether the participant is a hub user the facilitator can see: one 400 for an unknown and for a hidden one. */
async function participantIsKnown(reader: RegisterReader, hubUserId: string) {
  const read = await reader.listIn("person", "hubUser", [hubUserId], { fields: ["hubUser"], where: { personType: "internal" } });
  return read.ok ? { ok: true as const, known: read.value.length > 0 } : read;
}

const createKnowledgeSession: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  // Who may plan a session is decided before the request's shape is looked at, so another role learns nothing from a 400.
  const probe = decideAction(user, "create", factsOf("knowledge-session", { scope: user.scopes[0] ?? "none", sensitivity: "general", responsiblePerson: user.hubUserId }));
  if (!probe.allowed) {
    const logged = await refuse(reader.request, "createKnowledgeSession", "create", storeTableOf("knowledge-session"), probe);
    return logged.error.category === "log_unavailable" ? problem("log_unavailable") : problem("not_allowed");
  }
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const checked = checkedSessionCreate(call.body);
  if (!checked.ok) return refused(checked.field);
  const { title, participant, date, scope, sensitivity } = checked.value;
  // The scope and level are ones the facilitator holds (A-07).
  const decision = decideAction(user, "create", factsOf("knowledge-session", { scope, sensitivity, responsiblePerson: user.hubUserId }));
  if (!decision.allowed) {
    const logged = await refuse(reader.request, "createKnowledgeSession", "create", storeTableOf("knowledge-session"), decision);
    return logged.error.category === "log_unavailable" ? problem("log_unavailable") : problem("not_allowed");
  }
  return once(services, call, key.key, async () => {
    const known = await participantIsKnown(reader, participant);
    if (!known.ok) return problemOfWrite(reader, known.failure);
    if (!known.known) return refused("participant");
    const id = randomUUID();
    const written = await withMigrationChangeRecorded(recordingOf(services, reader), {
      step: "session-create", action: "create", table: "knowledge-session", id, scope, sensitivity,
      call: () => reader.request.store.createRecord(
        "knowledge-session",
        { title, participant, facilitator: user.hubUserId, date, status: "planned", recordsProposed: 0, recordsConfirmed: 0, scope, sensitivity },
        id,
      ),
    });
    return written.status === "success" ? { kind: "ok", body: { id, version: written.value.version }, status: 201 } : problemOfWrite(reader, written);
  });
};

const changeSessionStep: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const checked = checkedStep(call.body);
  if (!checked.ok) return refused(checked.field);
  const request = checked.value;
  const opened = await openSession(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const { session, viewer } = opened;
  const mayStep = request.step === "held" ? isFacilitator(session, viewer)
    : request.step === "spot-check" ? viewer.maySpotCheck : isFacilitator(session, viewer) || viewer.maySpotCheck;
  if (!mayStep) return forbidden(reader, "changeSessionStep", session.id);
  return once(services, call, key.key, async () => {
    if (session.version !== version) return problem("conflict");
    const why = stepConflict(session, request.step);
    if (why !== undefined) return refusedConflict(reader, "changeSessionStep", session.id, why);
    const today = CANBERRA_DATE.format(clock(services));
    const user = await reader.user();
    let changes: Record<string, string>;
    if (request.step === "held") {
      const heldOn = request.heldOn ?? today;
      if (heldOn > today) return refused("heldOn");
      changes = { status: "held", heldOn };
    } else if (request.step === "spot-check") {
      changes = { spotCheckBy: user.hubUserId, spotCheckAt: clock(services).toISOString(), ...(request.note === undefined ? {} : { spotCheckNote: request.note }) };
    } else {
      changes = { status: "closed" };
    }
    const written = await withMigrationChangeRecorded(recordingOf(services, reader), {
      step: "session-step", action: "edit", table: "knowledge-session", id: session.id, scope: text(session.scope), sensitivity: session.sensitivity as SensitivityLevel,
      call: () => reader.request.store.updateRecord("knowledge-session", session.id, version, changes),
    });
    return written.status === "success" ? { kind: "ok", body: { id: session.id, version: written.value.version } } : problemOfWrite(reader, written);
  });
};

/** The pointer to the stored transcript, as the session's `transcriptLink` holds it. */
const linkOf = (pointer: { ref: { driveId: string; itemId: string }; webUrl: string }): string =>
  JSON.stringify({ driveId: pointer.ref.driveId, itemId: pointer.ref.itemId, webUrl: pointer.webUrl });

function documentRefOf(link: unknown): { driveId: string; itemId: string } | undefined {
  try {
    const parsed = JSON.parse(text(link)) as { driveId?: unknown; itemId?: unknown };
    return typeof parsed.driveId === "string" && typeof parsed.itemId === "string" ? { driveId: parsed.driveId, itemId: parsed.itemId } : undefined;
  } catch {
    return undefined;
  }
}

/** The answer for a document store that failed: nothing is stored or linked. */
function problemOfDocumentFailure(category: string): RegisterDoorOutcome {
  if (category === "not_found" || category === "not_allowed") return problem("not_found");
  return category === "timeout" ? problem("outcome_unknown") : unavailable;
}

const attachSessionDocument: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const checked = checkedDocument(call.body);
  if (!checked.ok) return refused(checked.field);
  const opened = await openSession(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const { session, viewer } = opened;
  if (!isFacilitator(session, viewer)) return forbidden(reader, "attachSessionDocument", session.id);
  return once(services, call, key.key, async () => {
    if (session.version !== version) return problem("conflict");
    if (session.status !== "held") return refusedConflict(reader, "attachSessionDocument", session.id, "wrong_status");
    const documents = services.access.documentStoreFor?.(call.claims, call.requestId);
    if (documents === undefined) return unavailable;
    // The folder is the one for the session's scope and level: F-007 reads them from the session, never from the caller.
    // Stored with F-024's label pacing: transcripts attached close together can use up the label connector's limit.
    const stored = await storeWithLabelPacing(documents, {
      parent: { table: "knowledge-session", recordId: session.id }, hubDocumentId: documentIdOf(session.id),
      fileName: checked.value.fileName, title: checked.value.fileName.slice(0, 200), documentType: TRANSCRIPT_DOCUMENT_TYPE,
      documentDate: CANBERRA_DATE.format(clock(services)), content: Buffer.from(checked.value.text, "utf8"),
    });
    if (stored.status === "failure") return problemOfDocumentFailure(stored.error.category);
    // A file the label could not be put on is stored but not linked; a repeat finds the same file and tries the label again.
    if (stored.value.outcome !== "stored") return unavailable;
    const written = await withMigrationChangeRecorded(recordingOf(services, reader), {
      step: "session-document", action: "edit", table: "knowledge-session", id: session.id, scope: text(session.scope), sensitivity: session.sensitivity as SensitivityLevel,
      call: () => reader.request.store.updateRecord("knowledge-session", session.id, version, { transcriptLink: linkOf(stored.value.pointer) }),
    });
    return written.status === "success" ? { kind: "ok", body: { id: session.id, version: written.value.version } } : problemOfWrite(reader, written);
  });
};

// ----------------------------------------------------------------------------------------------------------- proposals

/** The proposals of a session as the signed-in user may read them. */
async function proposalsOf(reader: RegisterReader, sessionId: string) {
  return reader.listAll("session-proposal", { where: { knowledgeSession: sessionId }, fields: PROPOSAL_FIELDS }, PROPOSAL_PAGES);
}

const listSessionProposals: AreaDoor = async (services, call) => {
  for (const parameter of call.query.keys()) if (!["pageSize", "cursor"].includes(parameter)) return refused(parameter.slice(0, 60));
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const opened = await openSession(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const pageSize = await pageSizeOf(reader, call);
  if (isOutcome(pageSize)) return pageSize;
  const bound = { operation: "listSessionProposals", session: opened.session.id, pageSize };
  const start = startOf(services, call, bound);
  if (isOutcome(start)) return start;
  const read = await proposalsOf(reader, opened.session.id);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  // In the order they were written: a page never repeats one.
  const rows = [...read.value.rows].sort((first, second) => (first.id < second.id ? -1 : 1));
  const page = rows.slice(start, start + pageSize);
  const hidden = hiddenFieldsOf(await reader.user(), "interaction");
  const linkedIds = [...new Set(page.map((row) => text(row.linkTo)).filter((id) => id !== ""))];
  const named = linkedIds.length === 0 ? { ok: true as const, value: [] as StoredRecord[] } : await reader.listIn("person", "id", linkedIds, { fields: ["fullName"] });
  if (!named.ok) return problemOfWrite(reader, named.failure);
  const nameOf = new Map(named.value.map((row) => [row.id, text(row.fullName)]));
  const nextCursor = nextCursorOf(services, start + pageSize, rows.length, bound);
  return {
    kind: "ok",
    // A linked person the reader may not open has no name, and so no link, in what they are shown.
    body: { proposals: page.map((row) => proposalView(text(row.linkTo) !== "" && !nameOf.has(text(row.linkTo)) ? { ...row, linkTo: null } : row, hidden, nameOf.get(text(row.linkTo)))), ...(nextCursor ? { nextCursor } : {}) },
  };
};

const requestSessionProposals: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const opened = await openSession(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const { session, viewer } = opened;
  if (!isFacilitator(session, viewer) && !isParticipant(session, viewer)) return forbidden(reader, "requestSessionProposals", session.id);
  return once(services, call, key.key, async () => {
    // Proposals are asked for once, of a held session with its document.
    if (session.status !== "held" || !hasDocument(session) || Number(session.recordsProposed ?? 0) > 0) return refusedConflict(reader, "requestSessionProposals", session.id, "wrong_status");
    const documents = services.access.documentStoreFor?.(call.claims, call.requestId);
    const ref = documentRefOf(session.transcriptLink);
    if (documents === undefined || ref === undefined) return unavailable;
    const downloaded = await documents.downloadDocument(ref);
    if (downloaded.status === "failure") return problemOfDocumentFailure(downloaded.error.category);
    // The transcript is text and nothing more: the source gets it and gives back proposals (FR-025).
    const answer = await boundProposalSource().proposalsFor({ sessionId: session.id, transcript: downloaded.value.bytes.toString("utf8") });
    if (!answer.ok) return { kind: "problem", problem: { kind: "unavailable", detail: "ai_unavailable" } };
    const items = answer.items.slice(0, MOST_PROPOSALS_PER_REQUEST);
    const links = new Map<(typeof items)[number], string>();
    for (const item of items) {
      if (item.proposalKind !== "person") continue;
      const found = await linkToOf(reader, item.proposedValues);
      if (!found.ok) return problemOfWrite(reader, found.failure);
      if (found.id !== undefined) links.set(item, found.id);
    }
    const { writes } = proposalWrites(session, items, links);
    if (writes.length === 0) return { kind: "ok", body: { status: "no_proposals", done: 0, remaining: 0 } };
    const written = await withMigrationChangeRecorded(recordingOf(services, reader), {
      step: "session-propose", action: "edit", table: "knowledge-session", id: session.id, scope: text(session.scope), sensitivity: session.sensitivity as SensitivityLevel,
      call: async () => {
        const applied = await reader.applyChangeSet([
          ...writes,
          { action: "update", table: "knowledge-session", id: session.id, version: session.version, changes: { recordsProposed: writes.length, status: "proposed" } },
        ]);
        return applied.status === "success" ? createSuccessResult({ operation: "requestSessionProposals", value: applied.value }) : applied;
      },
    });
    return written.status === "success" ? { kind: "ok", body: { status: "proposed", done: writes.length, remaining: 0 } } : problemOfWrite(reader, written);
  });
};

const decideSessionProposal: AreaDoor = async (services, call) => {
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const query = noQuery(call);
  if (query) return query;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const opened = await openSession(reader, call.route.id);
  if ("refusal" in opened) return opened.refusal;
  const { session } = opened;
  // The participant alone decides (grant condition session-participant), judged on the session's own participant.
  const user = await reader.user();
  const facts = { ...factsOf("session-proposal", { scope: text(session.scope), sensitivity: text(session.sensitivity) }), participant: text(session.participant) };
  const allowed = decideAction(user, "edit", facts);
  if (!allowed.allowed) {
    const logged = await refuse(reader.request, "decideSessionProposal", "edit", storeTableOf("session-proposal"), allowed, session.id);
    return logged.error.category === "log_unavailable" ? problem("log_unavailable") : problem("not_allowed");
  }
  const checked = checkedDecision(call.body);
  if (!checked.ok) return refused(checked.field);
  const proposalId = call.route.secondId;
  if (proposalId === undefined || !UUID.test(proposalId)) return problem("not_found");
  return once(services, call, key.key, async () => {
    const read = await proposalsOf(reader, session.id);
    if (!read.ok) return problemOfWrite(reader, read.failure);
    const proposal = read.value.rows.find((row) => row.id === proposalId);
    if (proposal === undefined) return problem("not_found");
    if (proposal.version !== version) return problem("conflict");
    return decideProposalStep({
      recording: recordingOf(services, reader), session, proposal, version,
      others: read.value.rows.filter((row) => row.id !== proposalId), decision: checked.value,
    });
  });
};

export const KNOWLEDGE_DOORS: Partial<Record<string, AreaDoor>> = {
  listKnowledgeSessions, createKnowledgeSession, getKnowledgeSession, changeSessionStep, attachSessionDocument,
  listSessionProposals, requestSessionProposals, decideSessionProposal,
};
