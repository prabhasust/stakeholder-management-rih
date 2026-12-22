// The port of the assistant connector, CON-11 (contracts/assistant-port.md 1.2.0 and F-020's 1.3.0 delta; data-model §2).
// It is the only way hub code reaches the assistant (FR-001, FR-002). The connector maps the vendor's reply shape
// only: it never decides "no sources found"; the BFF's answer-view.ts does (plan feedback 2 item 10).
import type { RequestContext } from "../shared/request-context";
import type { ConnectorResult } from "../shared/result";
import type { ConnectorMode } from "../shared/types";

/** The longest question the hub sends, after trimming (data-model §2). */
export const QUESTION_MAX_CHARACTERS = 2000;
/** The longest answer text the connector passes on. */
export const ANSWER_MAX_CHARACTERS = 20_000;
/**
 * The most citations one answer may carry. 167 is the six-week reference answer (FS-ASK-01: 157 sources in pack 2.12.0)
 * and a margin of 10 (CR-F016-10). It is raised only by change request: each source is read again as the asking user.
 */
export const CITATION_MAX_COUNT = 167;

/** One question. No other field may be sent: nothing from a hub record goes with it (FR-015). */
export interface AskQuestion {
  questionText: string;
  /** UUID v4; sent as x-ms-client-request-id (FR-016). */
  requestIdentifier: string;
}

/** A cited source, as `mapping.ts` turned it into a hub identity. Only `mapping.ts` builds one. */
export type AssistantCitation =
  | { kind: "record"; record: { table: string; id: string } }
  | { kind: "document"; document: { driveId: string; itemId: string } }
  | { kind: "unknown" };

/**
 * The reply in the vendor's terms: a message with its text and citations, no message at all, the write refusal
 * event, or the decline event (`srih.declined`, CR-F028-02: the assistant will not answer an off-topic question or an
 * opinion about a person; it carries no text). A message may have empty text or no citation; what that means is the BFF's to decide.
 */
export type AssistantReply =
  | { kind: "message"; answerText: string; citations: AssistantCitation[] }
  | { kind: "no_message" }
  | { kind: "write_refused" }
  | { kind: "declined" };

/** The failure categories the port may return (a subset of F-002's shared categories). */
export type AssistantFailureCategory = "throttled" | "timeout" | "bad_data" | "unavailable" | "unauthorised" | "forbidden";

/** Who is asking, and the token the assistant receives. A `service` identity is refused (FR-001). */
export interface AssistantCallContext {
  identity: { kind: "signed-in" | "service"; reference: string };
  /** The user's delegated token; never logged. */
  userToken: string;
  requestContext: RequestContext;
}

export interface AssistantHealth {
  status: "ok" | "unavailable";
  mode: ConnectorMode;
}

// ----- F-020 (CR-F020-02, port 1.3.0): proposing the fields of a capture item -----

/** The capture fields the assistant may propose (data-model §1.1 of F-020). */
export type CaptureAiField = "summary" | "sentiment" | "topics" | "people" | "organisations" | "roles" | "deadlines";

/** A sender, recipient, organiser or attendee as the source shows them. */
export interface CaptureParty {
  name: string;
  address: string;
}

/**
 * One capture item's source content. The source kind has no `note`: a pasted note can never be sent (FR-004). The
 * connector adds `instructionsVersion` itself, from the instruction file, so a caller cannot send another (NFR-AI-10).
 */
export type CaptureProposalRequest = {
  /** UUID v4; sent as x-ms-client-request-id and written in the connector's diagnostic (FR-016). */
  requestIdentifier: string;
  /** Only the fields in Suggest mode for this user (FR-022, FR-025). */
  requestedFields: readonly CaptureAiField[];
  subject: string;
  /** Plain text, cut by the caller at 32,000 characters as written. */
  body: string;
  bodyCut: boolean;
} & (
  | { sourceKind: "email"; from: CaptureParty; to: CaptureParty[]; sentAt: string }
  | { sourceKind: "meeting"; organiser: CaptureParty; attendees: CaptureParty[]; startsAt: string; endsAt: string }
);

/** The value of the assistant's proposal after the connector has projected it onto the declared properties and checked it. */
export interface CaptureProposalValue {
  summary?: { text: string; spans: Array<{ start: number; end: number }> };
  /** Class `opinion`, inbound only. Whether it is on the scale is the BFF's check (PC-05). */
  sentiment?: string;
  topics?: Array<{ topicId: string }>;
  people?: Array<{ personId?: string; name: string }>;
  organisations?: Array<{ organisationId: string; personId: string }>;
  roles?: Array<{ personId: string; roleId: string }>;
  deadlines?: Array<{ title: string; madeBy: "client" | "stakeholder"; dueDate?: string | null; dateAsWritten?: string | null; ownerPersonId?: string | null }>;
}

/** A proposal, or none for a source the assistant has no proposal for. Never a partial value (FR-026). */
export type CaptureProposalReply =
  | { kind: "proposal"; value: CaptureProposalValue; droppedActivityCount: number; droppedPartCount: number }
  | { kind: "no_proposal"; droppedActivityCount: number };

// ----- F-030 (CR-F030-01, port 1.4.0): proposing the lines of a briefing pack -----

/** The time frames of a briefing pack (F-030 data-model §1). */
export type BriefingTimeFrame = "last-6-weeks" | "last-3-months" | "last-6-months" | "last-12-months" | "last-24-months";

/** A record the hub may offer to the assistant as a source: its table and id, never its content. */
export interface BriefingSourceReference {
  table: string;
  id: string;
}

/**
 * Ids only (ADR-F030-02): no name, title or text of any record is a field here. The connector adds `instructionsVersion`
 * itself, from the instruction file, so a caller cannot send another (NFR-AI-10).
 */
export interface BriefingLinesRequest {
  /** UUID v4; sent as x-ms-client-request-id (FR-026). */
  requestIdentifier: string;
  subjectKind: "person" | "organisation" | "issue" | "meeting";
  /** A hub record id; for a meeting, the uuid v5 of the event id, so no calendar id leaves the hub. */
  subjectId: string;
  /** 1 to 50 person ids; only for a meeting. One call per pack, also for a meeting (DEC-F030-18). */
  inviteeIds?: string[];
  timeFrame: BriefingTimeFrame;
  /** 0 to 20; empty means all roles. */
  roleIds: string[];
  /** 1 to 400 records the user may open. An empty list means no call is made. */
  candidateSources: BriefingSourceReference[];
}

/** One line the assistant proposes. The BFF, not the connector, checks every citation (data-model §7). */
export interface BriefingLine {
  lineType: "relationship-summary" | "insight";
  text: string;
  citations: BriefingSourceReference[];
}

/** 0 to 8 lines, or none. Never a partial or mixed set. */
export type BriefingLinesReply =
  | { kind: "lines"; lines: BriefingLine[]; droppedActivityCount: number; droppedPartCount: number }
  | { kind: "no_lines"; droppedActivityCount: number };

/** The operations of CON-11, and nothing else (FR-002). */
export const ASSISTANT_OPERATIONS = ["askQuestion", "proposeCaptureFields", "proposeBriefingLines", "health", "capabilities"] as const;

export interface AssistantPort {
  /** Ask one question as the user. One new conversation per call; nothing kept afterwards (FR-006). */
  askQuestion(question: AskQuestion, context: AssistantCallContext): Promise<ConnectorResult<AssistantReply>>;
  /**
   * Send one capture item's source content as the user and read back one proposal (F-020). A read: it changes nothing
   * and is safe to ask again (FR-030). Anything in the reply but the declared values is dropped (FR-029).
   */
  proposeCaptureFields(request: CaptureProposalRequest, context: AssistantCallContext): Promise<ConnectorResult<CaptureProposalReply>>;
  /**
   * Send the ids of the records a user may open and read back up to 8 proposed briefing lines (F-030). A read: it changes
   * nothing and is safe to ask again. A `service` identity is refused `forbidden` with no call.
   */
  proposeBriefingLines(request: BriefingLinesRequest, context: AssistantCallContext): Promise<ConnectorResult<BriefingLinesReply>>;
  /** Reachability only: starts no conversation and sends no question (Story 6 scenario 7). */
  health(context: { requestContext: RequestContext }): Promise<ConnectorResult<AssistantHealth>>;
  /** `["askQuestion", "proposeCaptureFields", "proposeBriefingLines", "health", "capabilities"]`. */
  capabilities(): ConnectorResult<readonly string[]>;
}
