// F-033 T084 (FR-027, FR-028, FR-029; data-model §3.1; contracts/migration-bff.openapi.yaml SessionCreate, SessionStep, SessionDocument,
// KnowledgeSession): what a knowledge session is, as plain functions with no store and no clock of their own. The checks of what a
// caller sent, the rules of the steps, who may do what, and the view a session is shown as. The doors (knowledge-doors.ts) read,
// decide and write; this file only answers questions.
import { createHash } from "node:crypto";
import type { StoredRecord } from "../../../../connectors/record-store/port";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCOPES = ["network", "retail-facing"] as const;
const SENSITIVITIES = ["general", "sensitive", "restricted"] as const;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MOST_TITLE = 200;
const MOST_NOTE = 500;
/** CR-F033-05: a transcript is up to 200,000 characters. */
export const MOST_DOCUMENT_CHARACTERS = 200_000;
const FILE_NAME = /^[^/\\]+\.txt$/;

export type SessionStatus = "planned" | "held" | "proposed" | "confirmed" | "closed";
export type SessionAction = "held" | "attach-document" | "ask-proposals" | "decide-proposals" | "spot-check" | "close";

export const SESSION_FIELDS = [
  "title", "participant", "facilitator", "date", "heldOn", "status", "transcriptLink", "recordsProposed", "recordsConfirmed",
  "spotCheckBy", "spotCheckAt", "spotCheckNote", "scope", "sensitivity",
];

export type Checked<T> = { ok: true; value: T } | { ok: false; field: string };
const refused = (field: string): { ok: false; field: string } => ({ ok: false, field: field.slice(0, 60) });
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** A real calendar day (JavaScript would roll 30 February into March). */
function isRealDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE.test(value)) return false;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed) && new Date(parsed).toISOString().startsWith(value);
}

/** Only the contract's properties are taken, so a body that names `status` or `facilitator` is refused by that name. */
function onlyThese(body: Record<string, unknown>, allowed: readonly string[]): string | undefined {
  return Object.keys(body).find((name) => !allowed.includes(name));
}

export interface SessionCreate {
  title: string; participant: string; date: string; scope: (typeof SCOPES)[number]; sensitivity: (typeof SENSITIVITIES)[number];
}

export function checkedSessionCreate(body: unknown): Checked<SessionCreate> {
  if (!isObject(body)) return refused("body");
  const extra = onlyThese(body, ["title", "participant", "date", "scope", "sensitivity"]);
  if (extra !== undefined) return refused(extra);
  const { title, participant, date, scope, sensitivity } = body;
  if (typeof title !== "string" || title.trim() === "" || title.length > MOST_TITLE) return refused("title");
  if (typeof participant !== "string" || !UUID.test(participant)) return refused("participant");
  if (!isRealDate(date)) return refused("date");
  if (!(SCOPES as readonly unknown[]).includes(scope)) return refused("scope");
  if (!(SENSITIVITIES as readonly unknown[]).includes(sensitivity)) return refused("sensitivity");
  return { ok: true, value: { title: title.trim(), participant: participant.toLowerCase(), date, scope: scope as SessionCreate["scope"], sensitivity: sensitivity as SessionCreate["sensitivity"] } };
}

export interface SessionStepRequest { step: "held" | "spot-check" | "close"; heldOn?: string; note?: string }

export function checkedStep(body: unknown): Checked<SessionStepRequest> {
  if (!isObject(body)) return refused("body");
  const extra = onlyThese(body, ["step", "heldOn", "note"]);
  if (extra !== undefined) return refused(extra);
  const { step, heldOn, note } = body;
  if (step !== "held" && step !== "spot-check" && step !== "close") return refused("step");
  if (heldOn !== undefined && !isRealDate(heldOn)) return refused("heldOn");
  if (note !== undefined && (typeof note !== "string" || note.length > MOST_NOTE)) return refused("note");
  return { ok: true, value: { step, ...(heldOn === undefined ? {} : { heldOn }), ...(note === undefined ? {} : { note }) } };
}

export interface SessionDocumentRequest { fileName: string; text: string }

export function checkedDocument(body: unknown): Checked<SessionDocumentRequest> {
  if (!isObject(body)) return refused("body");
  const extra = onlyThese(body, ["fileName", "text"]);
  if (extra !== undefined) return refused(extra);
  const { fileName, text } = body;
  if (typeof fileName !== "string" || fileName.length < 1 || fileName.length > MOST_TITLE || !FILE_NAME.test(fileName)) return refused("fileName");
  if (typeof text !== "string" || text.length < 1 || text.length > MOST_DOCUMENT_CHARACTERS) return refused("text");
  return { ok: true, value: { fileName, text } };
}

/** The same file for the same session, so a repeat of the attach finds the document it stored and makes no second one (DEC-F007-06). */
export function documentIdOf(sessionId: string): string {
  const hex = createHash("sha256").update(`F-033 session document ${sessionId.toLowerCase()}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** Who is asking, as far as a session's rules care. */
export interface SessionViewer {
  hubUserId: string;
  /** May plan a session in this session's scope and level (a data steward or an S&E lead). */
  mayPlan: boolean;
  /** May record the spot-check (the data steward). */
  maySpotCheck: boolean;
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");

export const isFacilitator = (session: StoredRecord, viewer: SessionViewer): boolean => session.facilitator === viewer.hubUserId;
export const isParticipant = (session: StoredRecord, viewer: SessionViewer): boolean => session.participant === viewer.hubUserId;
export const hasDocument = (session: StoredRecord): boolean => text(session.transcriptLink) !== "";
const proposedCount = (session: StoredRecord): number => Number(session.recordsProposed ?? 0);

/** FR-027: the facilitator, the participant, and a steward or S&E lead of the scope open a session; no one else does. */
export const mayOpenSession = (session: StoredRecord, viewer: SessionViewer): boolean =>
  isFacilitator(session, viewer) || isParticipant(session, viewer) || viewer.mayPlan;

/**
 * Why a step cannot be taken now (the contract's 409 codes), or undefined when it can. `wrong_status` is any state the step does not
 * start from; `proposals_open` is a session whose proposals are not all decided; `spot_check_missing` is a close with no spot-check.
 */
export function stepConflict(session: StoredRecord, step: SessionStepRequest["step"]): "wrong_status" | "proposals_open" | "spot_check_missing" | undefined {
  const status = session.status as SessionStatus;
  const handByHand = status === "held" && proposedCount(session) === 0;
  if (step === "held") return status === "planned" ? undefined : "wrong_status";
  if (status === "planned" || status === "closed") return "wrong_status";
  if (status === "proposed") return "proposals_open";
  if (!handByHand && status !== "confirmed") return "wrong_status";
  if (step === "close" && text(session.spotCheckAt) === "") return "spot_check_missing";
  return undefined;
}

/** The actions open to this viewer on this session now (the contract's `actions`). */
export function actionsOf(session: StoredRecord, viewer: SessionViewer): SessionAction[] {
  const status = session.status as SessionStatus;
  const actions: SessionAction[] = [];
  const facilitator = isFacilitator(session, viewer);
  const participant = isParticipant(session, viewer);
  if (facilitator && status === "planned") actions.push("held");
  if (facilitator && status === "held") actions.push("attach-document");
  if ((facilitator || participant) && status === "held" && hasDocument(session) && proposedCount(session) === 0) actions.push("ask-proposals");
  if (participant && status === "proposed") actions.push("decide-proposals");
  if (viewer.maySpotCheck && stepConflict(session, "spot-check") === undefined) actions.push("spot-check");
  if ((facilitator || viewer.maySpotCheck) && stepConflict(session, "close") === undefined) actions.push("close");
  return actions;
}

type UserRef = { id: string; displayName: string };

/** The view of a session (contract KnowledgeSession). The transcript's pointer is never shown, only whether there is one. */
export function sessionView(session: StoredRecord, userRef: (hubUserId: string) => UserRef, viewer: SessionViewer) {
  const spotCheckBy = text(session.spotCheckBy);
  return {
    id: session.id,
    version: session.version,
    title: text(session.title),
    participant: userRef(text(session.participant)),
    facilitator: userRef(text(session.facilitator)),
    date: text(session.date).slice(0, 10),
    ...(text(session.heldOn) === "" ? {} : { heldOn: text(session.heldOn).slice(0, 10) }),
    status: session.status,
    hasDocument: hasDocument(session),
    recordsProposed: proposedCount(session),
    recordsConfirmed: Number(session.recordsConfirmed ?? 0),
    ...(spotCheckBy === "" ? {} : { spotCheckBy: userRef(spotCheckBy), spotCheckAt: text(session.spotCheckAt) }),
    sensitivity: session.sensitivity,
    actions: actionsOf(session, viewer),
  };
}
