// The knowledge session screens' client (F-033 contracts/migration-bff.openapi.yaml; NFR-INT-06). It calls only the backend-for-frontend,
// as every feature client does (`backendDoor`), so a failure is the records client's `RecordsProblem`; for a 409 or the 503 of an
// unavailable AI the problem's `detail` is the code (wrong_status, proposals_open, spot_check_missing, not_available_yet, ai_unavailable).
// A change carries the action's Idempotency-Key and the version it read as If-Match.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { WriteAction } from "../../shared/records/records-client";
import type { components } from "../migration/migration-types";

type Schemas = components["schemas"];
export type KnowledgeSession = Schemas["KnowledgeSession"];
export type SessionProposal = Schemas["SessionProposal"];
export type SessionCreate = Schemas["SessionCreate"];
export type SessionStep = Schemas["SessionStep"];
export type SessionDocument = Schemas["SessionDocument"];
export type ProposalDecision = Schemas["ProposalDecision"];
export type ProposalDecisionResult = Schemas["ProposalDecisionResult"];
export type SessionAction = KnowledgeSession["actions"][number];
export interface WriteResult { id: string; version: string }

export interface KnowledgeClient {
  listSessions: (cursor?: string) => Promise<{ sessions: KnowledgeSession[]; nextCursor?: string }>;
  createSession: (action: WriteAction, body: SessionCreate) => Promise<WriteResult>;
  getSession: (id: string) => Promise<KnowledgeSession>;
  changeStep: (action: WriteAction, session: KnowledgeSession, body: SessionStep) => Promise<WriteResult>;
  attachDocument: (action: WriteAction, session: KnowledgeSession, body: SessionDocument) => Promise<WriteResult>;
  listProposals: (sessionId: string, cursor?: string) => Promise<{ proposals: SessionProposal[]; nextCursor?: string }>;
  requestProposals: (action: WriteAction, sessionId: string) => Promise<unknown>;
  decide: (action: WriteAction, sessionId: string, proposal: SessionProposal, body: ProposalDecision) => Promise<ProposalDecisionResult>;
}

const PAGE_SIZE = 25;

export function createKnowledgeClient(signIn: BackendDoorOptions): KnowledgeClient {
  const send = backendDoor("/api/v1/knowledge-sessions", signIn);
  const get = <Reply>(path: string) => send(path, { method: "GET" }) as Promise<Reply>;
  const keyed = (action: WriteAction, version?: string): Record<string, string> =>
    version === undefined ? { "Idempotency-Key": action.idempotencyKey } : { "Idempotency-Key": action.idempotencyKey, "If-Match": version };
  const sessionPath = (id: string, part = "") => `/${encodeURIComponent(id)}${part}`;
  return {
    listSessions: (cursor) => get(`${queryText({ pageSize: PAGE_SIZE, cursor })}`),
    createSession: (action, body) => send("", { method: "POST", headers: keyed(action), body }) as Promise<WriteResult>,
    getSession: (id) => get(sessionPath(id)),
    changeStep: (action, session, body) => send(sessionPath(session.id, "/step"), { method: "POST", headers: keyed(action, session.version), body }) as Promise<WriteResult>,
    attachDocument: (action, session, body) => send(sessionPath(session.id, "/document"), { method: "POST", headers: keyed(action, session.version), body }) as Promise<WriteResult>,
    listProposals: (sessionId, cursor) => get(sessionPath(sessionId, `/proposals${queryText({ pageSize: PAGE_SIZE, cursor })}`)),
    requestProposals: (action, sessionId) => send(sessionPath(sessionId, "/proposals"), { method: "POST", headers: keyed(action) }),
    decide: (action, sessionId, proposal, body) =>
      send(sessionPath(sessionId, `/proposals/${encodeURIComponent(proposal.id)}/decision`), { method: "POST", headers: keyed(action, proposal.version), body }) as Promise<ProposalDecisionResult>,
  };
}
