// The assistant interface tests' in-process hub (F-029 T021, T022, ...). The hub's server runs in this process against the REAL
// records mock, the REAL documents mock and the REAL assistant mock; only the token check is a fake that gives each seeded
// user's claims (as tests/support/access-backend.ts does), because the real identity seed cannot be served until a person
// records its review (GEN-038). It is an early warning, never proof of an access rule (AGENTS.md); the started system is the
// proof, and it is `not run (GEN-038 review record missing)` for the real seed.
import { randomUUID } from "node:crypto";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { ACCESS_LOG_ENTITY_SET, type ColumnValues } from "../../mocks/record-store/store";
import { createDocumentsMock } from "../../mocks/document-store/server";
import type { SecurityEvent } from "../../packages/security-domain/src/ports/records";
import { createSimulatedAssistantServices, type AssistantHarness, type StartedAssistantMock, type StartedDocumentsMock } from "../../scripts/simulated-assistant-services";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import type { InterfaceSettings } from "../../services/bff/src/assistant-interface/settings";
import type { TestResponse } from "./identity-mock-harness";
import { startAssistantMockAlone } from "./assistant-mock-harness";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";
import { CLIENTS, TEST_USERS, type TestUserKey } from "./interface-users";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test changes nested profile settings

export const QUESTIONS_PATH = "/api/v1/assistant-interface/questions";
export const OPERATIONS_PATH = "/api/v1/assistant-interface/operations";
export const ASK_PANE_PATH = "/api/v1/assistant/questions";

/** The profile as a 1.5.0 profile: the web client is the hub's one client, and the two mock assistants are approved. */
export function toProfile150(profile: Json): void {
  profile.schemaVersion = "1.5.0";
  profile.identity.hubClientIds = [CLIENTS.web];
  profile.assistantInterface = {
    approvedAssistants: [
      { clientId: CLIENTS.approvedA, name: "assistant-client-mock-a" },
      { clientId: CLIENTS.approvedB, name: "assistant-client-mock-b" },
    ],
  };
}

export interface InterfaceWorldOptions {
  /** The `CON18_*` settings the server is given. Simulated by default. */
  interfaceSettings?: InterfaceSettings;
  /** Test-only seams of CON-11 (an attempt limit, a Retry-After, a clock). */
  assistantHarness?: AssistantHarness;
  /** Changes the profile JSON after it has been raised to 1.5.0. */
  changeProfile?: (profile: Json) => void;
  /** Any other server option. */
  serverOptions?: Record<string, unknown>;
}

export interface CallOptions {
  /** The bearer token. None sends no authorization header. */
  token?: string;
  body?: unknown;
  rawBody?: string;
  requestId?: string;
  headers?: Record<string, string>;
}

export interface InterfaceWorld {
  world: AccessBackend;
  url: string;
  assistant: StartedAssistantMock;
  documents: StartedDocumentsMock;
  /** A fake-verified token for a test user, issued to a client (the first approved assistant by default). */
  tokenFor(user: TestUserKey | string, claims?: Record<string, unknown>): string;
  /** The Ask pane's own token for a user: the web client. */
  webTokenFor(user: TestUserKey | string): string;
  call(method: string, path: string, options?: CallOptions): Promise<TestResponse>;
  ask(user: TestUserKey | string, question: string, options?: { clientId?: string; requestId?: string }): Promise<TestResponse>;
  askPane(user: TestUserKey | string, question: string, requestId?: string): Promise<TestResponse>;
  /** Switches the hub's AI on or off as the hub administrator, through the hub's own switch route (not through the interface). */
  setAiSwitch(enabled: boolean): Promise<TestResponse>;
  /** Everything the assistant mock has been asked (a question is two calls: the new conversation and the activity). */
  assistantCalls(): ReturnType<StartedAssistantMock["mock"]["statusView"]>["requests"];
  /** Sets the assistant mock's fault mode (`down`, `slow`, `throttled`, `bad_data`, `duplicate`, or `none`), as mock control does. */
  setAssistantFault(mode: FaultMode): void;
  /** The assistant mock's calls for one request id (the mock keeps only its latest 100 calls, so a count over time is not safe). */
  assistantCallsFor(requestId: string): ReturnType<StartedAssistantMock["mock"]["statusView"]>["requests"];
  /** The backend's own request log (one line per sign-in and per refusal). */
  authLogEntries(): ReadonlyArray<{ eventType: string; requestId: string; reason?: string }>;
  /** Every call the records mock has logged (outcome and field names, no values), oldest first. */
  recordsRequestLog(): ReadonlyArray<{ outcome: string; fieldNames: string[]; requestIdentifier: string }>;
  /** The rows of F-006's access log, as stored. */
  accessLogRows(): ColumnValues[];
  /** Only the AI query entries. */
  aiQueryRows(): ColumnValues[];
  /** The `ai.query` events the hub queued for the security tools. */
  aiQueryEvents(): Promise<SecurityEvent[]>;
  close(): Promise<void>;
}

const hubUserIdOf = (user: string): string => (user in TEST_USERS ? TEST_USERS[user as TestUserKey] : user);

export async function startInterfaceWorld(options: InterfaceWorldOptions = {}): Promise<InterfaceWorld> {
  // The harness's Retry-After (T-FLT-01) is the mock's own option, so it is given here as the started system gives it.
  const alone = await startAssistantMockAlone({ retryAfterSeconds: options.assistantHarness?.retryAfterSeconds });
  const run = alone.mock.createRun();
  const assistant: StartedAssistantMock = {
    mock: alone.mock, runId: run.runId, runCredential: run.runCredential, url: alone.url, certificatePem: alone.certificatePem,
    identity: alone.identity, close: alone.close,
  };
  const documentsMock = createDocumentsMock({ manager: alone.manager });
  const documentsRun = documentsMock.createRun("SEED-USER-004", { tokensForHubUsers: true });
  const documentsListening = await documentsMock.listen(0);
  const documents: StartedDocumentsMock = { url: documentsListening.url, certificatePem: documentsListening.certificatePem, run: documentsRun, mock: documentsMock };
  const outbox = createInMemorySecurityEventOutbox();

  const world = await startAccessBackend({
    changeProfile: (profile) => { toProfile150(profile); options.changeProfile?.(profile); },
    assistantFor: (access) => createSimulatedAssistantServices("simulated", assistant, documents, access, options.assistantHarness),
    serverOptions: { securityEvents: outbox, powerAppClientIds: [], interfaceSettings: options.interfaceSettings, ...options.serverOptions },
  });

  const claimsOf = (user: string) => {
    const seeded = seededUsers().find((candidate) => candidate.hubUserId === hubUserIdOf(user));
    if (!seeded) throw new Error(`${user} is not a seeded hub user.`);
    return seeded;
  };
  const tokenFor = (user: string, claims: Record<string, unknown> = {}) => fakeTokenFor(claimsOf(user), { azp: CLIENTS.approvedA, ...claims });
  const call: InterfaceWorld["call"] = (method, path, callOptions = {}) => {
    const headers: Record<string, string> = { "x-request-id": callOptions.requestId ?? randomUUID(), ...callOptions.headers };
    if (callOptions.token !== undefined) headers.authorization = `Bearer ${callOptions.token}`;
    const body = callOptions.rawBody ?? (callOptions.body === undefined ? undefined : JSON.stringify(callOptions.body));
    if (body !== undefined) headers["content-type"] = "application/json";
    return world.backend.request(path, { method, headers, body });
  };
  return {
    world, url: world.backend.baseUrl, assistant, documents, tokenFor,
    webTokenFor: (user) => tokenFor(user, { azp: CLIENTS.web }),
    call,
    ask: (user, question, askOptions = {}) => call("POST", QUESTIONS_PATH, {
      token: tokenFor(user, { azp: askOptions.clientId ?? CLIENTS.approvedA }), body: { question }, requestId: askOptions.requestId,
    }),
    askPane: (user, question, requestId) => call("POST", ASK_PANE_PATH, { token: tokenFor(user, { azp: CLIENTS.web }), body: { question }, requestId }),
    setAiSwitch: (enabled) => call("PUT", "/api/v1/ai/switch", { token: tokenFor("hubAdministrator", { azp: CLIENTS.web }), body: { enabled } }),
    setAssistantFault: (mode) => { if (!alone.manager.setFault(run.runId, mode)) throw new Error(`The assistant mock refused the fault mode ${mode}.`); },
    assistantCalls: () => assistant.mock.statusView(assistant.runId).requests,
    assistantCallsFor: (requestId) => assistant.mock.statusView(assistant.runId).requests.filter((entry) => entry.requestId === requestId),
    authLogEntries: () => world.backend.log.entries,
    recordsRequestLog: () => world.records.manager.status(world.records.run.runId)?.requestLog ?? [],
    accessLogRows: () => world.records.mock.readRows(world.records.run.runId, ACCESS_LOG_ENTITY_SET),
    aiQueryRows: () => world.records.mock.readRows(world.records.run.runId, ACCESS_LOG_ENTITY_SET).filter((row) => row.srih_action === "ai-query"),
    async aiQueryEvents() {
      const entries = await outbox.listDue(new Date(8.64e15));
      return entries.map((entry) => entry.event).filter((event) => event.type === "ai.query");
    },
    async close() {
      await world.close();
      await documentsListening.close();
      await alone.close();
    },
  };
}
