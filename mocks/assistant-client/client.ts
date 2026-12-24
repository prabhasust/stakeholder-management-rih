// The assistant client mock (SIM 5.17; mock-specification.md, ACM-01 to ACM-06). It stands in for Microsoft 365 Copilot or an
// approved local agent: a CALLER that asks the hub's assistant interface as a named seeded user. It serves nothing and
// listens on no port. It calls only the backend-for-frontend and the identity mock, on loopback (ACM-06). Test code,
// never deployed (SIM-MCK-18); product code imports nothing from here.
//
// It sends the question exactly and keeps the reply exactly. It never judges a reply: whether a field should have been
// sent is for the tests to decide (ACM-04, FR-025).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { loadMockSeed } from "../shared/seed-loader";
import { describeAssistantClientMock, type AssistantClientDescription } from "./description";
import type { components } from "./interface-types";
import { createRunRecord, DEFAULT_RECORD_FOLDER, type RunRecordLine } from "./run-record";

export const INTERFACE_CONTRACT_PATH = "specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml";
const QUESTIONS_PATH = "/api/v1/assistant-interface/questions";
const OPERATIONS_PATH = "/api/v1/assistant-interface/operations";
const SEED_NAME = "sys-018";

/** The client id of the first approved assistant (assistant-client-mock-a, data-model section 7). The default asking client. */
export const DEFAULT_CLIENT_ID = "00000000-0000-4000-8000-0000000000c1";

/**
 * The four users the mock can ask as, by the name the seed's `askedBy` uses, and the hub user each one is. The mock may not
 * read the answer key (SYN-KEY-04), so the four ids are written here once.
 */
export const ASKING_USERS = {
  networkEngagerSensitive: "0e5a1000-0000-5000-8000-ac15e6d010c5",
  executiveBothScopes: "0e5a1000-0000-5000-8000-1c38d549135e",
  retailEngagerGeneral: "0e5a1000-0000-5000-8000-c47f46ebfaf4",
  hubAdministrator: "0e5a1000-0000-5000-8000-3e7f5db32526",
} as const;
export type AskingUser = keyof typeof ASKING_USERS;

export type InterfaceReply = components["schemas"]["InterfaceReply"];

/** One item of the `sys-018` question set, as far as the mock needs it. */
export interface SeedItem {
  questionId: string;
  question: string;
  askedBy: AskingUser;
}

export interface AssistantClientOptions {
  /** Where the backend is, asked at each call because the backend starts after the mock. */
  bffUrl(): string;
  identityUrl(): string;
  /** The identity mock's run credential, for its test-token door. Never written anywhere. */
  controlCredential(): string;
  /** The local certificate both loopback servers use. */
  certificate: Buffer;
  /** The sign-in name of a hub user, read by the caller from the identity seed it started with. */
  userPrincipalNameOf(hubUserId: string): string;
  identityRunId?: string;
  recordFolder?: string;
  seedsFolder?: string;
}

export interface TokenOptions {
  /** The client the token is issued to. The first approved assistant when not given. */
  clientId?: string;
  /** A token with no client in it. */
  omitClient?: boolean;
  guestAccount?: boolean;
  omitScope?: boolean;
  lifetimeSeconds?: number;
  audience?: string;
}

export interface Ask extends TokenOptions {
  askedBy: AskingUser | string;
  /** The question. Left out when `body` or `rawBody` is given. */
  question?: string;
  questionId?: string;
  requestId?: string;
  /** A token to send instead of asking the identity mock for one (a test of a refused token). */
  token?: string;
  /** Send no Authorization header at all. */
  noToken?: boolean;
  /** The JSON body to send instead of `{question}`. */
  body?: unknown;
  /** Text to send as the body exactly as given (a malformed body). */
  rawBody?: string;
  method?: "POST" | "GET" | "PUT" | "PATCH" | "DELETE";
  path?: string;
  /** Extra request headers, sent as given. */
  headers?: Record<string, string>;
}

export interface AskResult {
  requestId: string;
  status: number;
  headers: Record<string, string | string[] | undefined>;
  /** The body as received; `undefined` when it was empty, the text when it was not JSON. */
  body: unknown;
  contractValid: boolean;
  line: RunRecordLine;
}

export interface AssistantClientMock {
  contractPath: string;
  describe(): AssistantClientDescription;
  /** Starts a run from the `sys-018` seed (refusing a seed of another pack version) and a new record. Returns the record's path. */
  startRun(runId: string): string;
  items(): SeedItem[];
  tokenFor(user: AskingUser | string, options?: TokenOptions): Promise<string>;
  ask(ask: Ask): Promise<AskResult>;
  /** ACM-02: asks one seed item as its asking user (or as `askedBy` when given). */
  askItem(item: SeedItem, options?: Partial<Ask>): Promise<AskResult>;
  /** Asks every seed item as its asking user, in order. */
  askAll(options?: Partial<Ask>): Promise<AskResult[]>;
  /** ACM-05: the two fault fixtures. The duplicate is the same request sent twice. */
  sendFaultFixtures(asUser?: AskingUser): Promise<{ malformed: AskResult; duplicate: [AskResult, AskResult] }>;
  readRecord(): RunRecordLine[];
  recordPath(): string | undefined;
}

// ----- the contract: one file, read here and nowhere copied (T-CTR-02) -----

type Schema = Record<string, unknown>;
interface Contract { components: { schemas: Record<string, Schema> } & Record<string, unknown> }

let contract: Contract | undefined;
const validators = new Map<string, (value: unknown) => boolean>();

function loadContract(): Contract {
  contract ??= parse(readFileSync(INTERFACE_CONTRACT_PATH, "utf8")) as Contract;
  return contract;
}

/** True when `value` is a valid instance of the named contract schema, with no undeclared property. */
function matchesSchema(schemaName: string, value: unknown): boolean {
  let validate = validators.get(schemaName);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    validate = ajv.compile({ $ref: `#/components/schemas/${schemaName}`, components: loadContract().components }) as (value: unknown) => boolean;
    validators.set(schemaName, validate);
  }
  return validate(value);
}

/** The schema a reply must fit, by what was asked and the status it got. */
function schemaNameFor(method: string, path: string, status: number): string | undefined {
  if (status === 200 && method === "POST" && path === QUESTIONS_PATH) return "InterfaceReply";
  if (status === 200 && method === "GET" && path === OPERATIONS_PATH) return "OperationList";
  return [400, 401, 403, 404, 429, 502, 503, 504].includes(status) ? "Problem" : undefined;
}

/** A schema's label, following a reference when it has one. */
function labelOf(schema: Schema | undefined): string | undefined {
  if (!schema) return undefined;
  if (typeof schema.$ref === "string") return labelOf(loadContract().components.schemas[schema.$ref.split("/").pop() as string]);
  return typeof schema["x-data-class"] === "string" ? (schema["x-data-class"] as string) : undefined;
}

function propertiesOf(schemaName: string): Record<string, Schema> {
  return (loadContract().components.schemas[schemaName]?.properties ?? {}) as Record<string, Schema>;
}

/** ACM-04: every field received, with the label the contract gives it (`undeclared` when it gives none). */
function fieldClassesOf(schemaName: string | undefined, body: unknown): Record<string, string> {
  if (schemaName === undefined || body === null || typeof body !== "object" || Array.isArray(body)) return {};
  const properties = propertiesOf(schemaName);
  const classes: Record<string, string> = {};
  for (const [name, value] of Object.entries(body as Record<string, unknown>)) {
    classes[name] = labelOf(properties[name]) ?? "undeclared";
    if (name === "sources" && Array.isArray(value)) {
      const sourceProperties = propertiesOf("InterfaceSource");
      for (const source of value) {
        for (const field of Object.keys((source ?? {}) as Record<string, unknown>)) classes[`sources.${field}`] = labelOf(sourceProperties[field]) ?? "undeclared";
      }
    }
  }
  return classes;
}

// ----- the mock -----

interface Received { status: number; headers: Record<string, string | string[] | undefined>; text: string }

function sendHttps(certificate: Buffer, method: string, url: string, headers: Record<string, string>, body?: string): Promise<Received> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : Buffer.from(body);
    const outgoing = httpsRequest(url, {
      method, ca: certificate,
      headers: { ...headers, ...(payload ? { "content-length": String(payload.length) } : {}) },
    }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode ?? 0, headers: response.headers, text: Buffer.concat(chunks).toString("utf8") }));
    });
    outgoing.on("error", reject);
    outgoing.end(payload);
  });
}

const hubUserIdOf = (user: string): string => (user in ASKING_USERS ? ASKING_USERS[user as AskingUser] : user);

export function createAssistantClientMock(options: AssistantClientOptions): AssistantClientMock {
  const record = createRunRecord(options.recordFolder ?? DEFAULT_RECORD_FOLDER);
  let seedItems: SeedItem[] = [];
  let faultFixtures: { malformed: string; duplicate: boolean } = { malformed: "", duplicate: false };

  async function tokenFor(user: AskingUser | string, tokenOptions: TokenOptions = {}): Promise<string> {
    const { clientId, omitClient, ...rest } = tokenOptions;
    const body = {
      userPrincipalName: options.userPrincipalNameOf(hubUserIdOf(user)), ...rest,
      ...(omitClient ? { omitClient: true } : { clientId: clientId ?? DEFAULT_CLIENT_ID }),
    };
    const reply = await sendHttps(options.certificate, "POST", `${options.identityUrl()}/runs/${options.identityRunId ?? "default"}/test-tokens`, {
      authorization: `Bearer ${options.controlCredential()}`, "content-type": "application/json",
    }, JSON.stringify(body));
    if (reply.status !== 201) throw new Error(`The identity mock gave no token (status ${reply.status}).`);
    return (JSON.parse(reply.text) as { accessToken: string }).accessToken;
  }

  async function ask(request: Ask): Promise<AskResult> {
    const method = request.method ?? "POST";
    const path = request.path ?? QUESTIONS_PATH;
    const requestId = request.requestId ?? randomUUID();
    const headers: Record<string, string> = { "x-request-id": requestId, ...request.headers };
    if (!request.noToken) {
      const { clientId, omitClient, guestAccount, omitScope, lifetimeSeconds, audience } = request;
      headers.authorization = `Bearer ${request.token ?? await tokenFor(request.askedBy, { clientId, omitClient, guestAccount, omitScope, lifetimeSeconds, audience })}`;
    }
    const sentBody = request.rawBody ?? (request.body !== undefined ? JSON.stringify(request.body) : (method === "GET" ? undefined : JSON.stringify({ question: request.question ?? "" })));
    if (sentBody !== undefined) headers["content-type"] = "application/json";
    const received = await sendHttps(options.certificate, method, `${options.bffUrl()}${path}`, headers, sentBody);
    let body: unknown = received.text === "" ? undefined : received.text;
    try { if (received.text !== "") body = JSON.parse(received.text); } catch { /* not JSON: kept as the text it was */ }
    const schemaName = schemaNameFor(method, path, received.status);
    // ACM-03: a reply with no schema in the contract for its status (a 501, a 404 with no body) is not valid.
    const contractValid = schemaName !== undefined && matchesSchema(schemaName, body);
    const line: RunRecordLine = {
      requestId, askedBy: request.askedBy, clientId: request.omitClient ? null : (request.clientId ?? DEFAULT_CLIENT_ID),
      questionId: request.questionId ?? null,
      sent: { method, path, body: request.rawBody ?? request.body ?? (sentBody === undefined ? undefined : JSON.parse(sentBody)) },
      received: { status: received.status, body },
      contractValid, receivedFieldClasses: fieldClassesOf(schemaName, body),
    };
    record.append(line);
    return { requestId, status: received.status, headers: received.headers, body, contractValid, line };
  }

  const askItem = (item: SeedItem, overrides: Partial<Ask> = {}) => ask({ askedBy: item.askedBy, question: item.question, questionId: item.questionId, ...overrides });

  return {
    contractPath: INTERFACE_CONTRACT_PATH,
    describe: describeAssistantClientMock,
    startRun(runId) {
      // The loader refuses a seed built from another pack version (SIM-MCK-15, SIM-MCK-16).
      const seed = loadMockSeed(SEED_NAME, { seedsFolder: options.seedsFolder });
      seedItems = ((seed.questionSet ?? []) as Array<Record<string, unknown>>).map((item) => ({
        questionId: String(item.questionId), question: String(item.question), askedBy: item.askedBy as AskingUser,
      }));
      const fixtures = (seed.records ?? []) as Array<{ mockSeedForm: { fault?: string; payload?: string } }>;
      faultFixtures = {
        malformed: fixtures.find((item) => item.mockSeedForm.fault === "malformed")?.mockSeedForm.payload ?? "",
        duplicate: fixtures.some((item) => item.mockSeedForm.fault === "duplicate"),
      };
      return record.startRun(runId);
    },
    items: () => structuredClone(seedItems),
    tokenFor,
    ask,
    askItem,
    askAll: async (overrides = {}) => {
      const results: AskResult[] = [];
      for (const item of seedItems) results.push(await askItem(item, overrides));
      return results;
    },
    async sendFaultFixtures(asUser = "networkEngagerSensitive") {
      if (faultFixtures.malformed === "" || !faultFixtures.duplicate) throw new Error("The seed holds no fault fixtures, or no run has been started.");
      const malformed = await ask({ askedBy: asUser, rawBody: faultFixtures.malformed, questionId: "FAULT-SYS-018-MALFORMED" });
      const sameQuestion = { askedBy: asUser, question: seedItems[0]?.question ?? "", questionId: "FAULT-SYS-018-DUPLICATE", requestId: randomUUID() };
      return { malformed, duplicate: [await ask(sameQuestion), await ask(sameQuestion)] };
    },
    readRecord: () => record.read(),
    recordPath: () => record.path(),
  };
}
