// Shared harness of the F-037 mock tests (T017; FR-020, FR-022, FR-023; T-CTR-01).
// It starts the feeds mock and the portal mock on port 0 over one MockRunManager, so no test needs the whole system
// (and so none waits for the identity seed review record). Every reply a test reads through `call` is checked against
// the contract file the mock itself names (`contractPath` in its `description.ts`), and a reply that fails the
// contract makes the call throw, unless the test says it expects the failure (the `bad_data` fault).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { createConsultationPortalMock, type ConsultationPortalMock } from "../../mocks/sys-023-consultation-portal/server";
import { contractPath as portalContractPath } from "../../mocks/sys-023-consultation-portal/description";
import { createPublicFeedsMock, type PublicFeedsMock } from "../../mocks/sys-013-public-feeds/server";
import { contractPath as feedsContractPath } from "../../mocks/sys-013-public-feeds/description";
import { MockRunManager, type MockRun } from "../../mocks/shared/run-manager";
import { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID } from "../../mocks/shared/persona";

export { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID };
export const TEST_PERSONA_ID = "MOCK-TEST-PERSONA";
/** A persona of the simulation cast that neither mock may serve (the retail-side probe identity). */
export const PROBE_PERSONA_ID = "MOCK-RETAIL-PROBE-SERVICE";
/**
 * The seeded hub user the portal mock specification maps to the lodger: the first one whose only scope is Network and
 * whose clearance is General (mock-specifications/portal-mock.md).
 */
export const SEEDED_LODGER_ID = "0e5a1000-0000-5000-8000-716cdfc6d2b0";

export type Source = "feeds" | "portal";

/** The simulated time every run starts at (T). Nothing here depends on today's date. */
export const SIMULATION_NOW = new Date("2027-03-01T00:00:00.000Z");
export const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

/** The simulated time `days` from T, as a Date. The seeds hold their dates as day offsets from T. */
export const daysFromT = (days: number): Date => new Date(SIMULATION_NOW.getTime() + days * DAY_MILLISECONDS);

export interface Reply {
  status: number;
  headers: Headers;
  /** The parsed JSON body, or undefined when the reply had none. */
  body: unknown;
  text: string;
  /** What the contract says is wrong with this reply; empty when it matches. */
  contractErrors: string[];
}

export interface CallOptions {
  /** A header set to `null` is left out; the harness otherwise sends a fresh `x-request-id`. */
  headers?: Record<string, string | null>;
  body?: unknown;
  /** A raw body, sent as it is (for an oversize or unfinished body). */
  rawBody?: string;
  /** The test expects this reply to break the contract (the `bad_data` fault); the call then does not throw. */
  expectContractFailure?: boolean;
}

export interface SourceRun {
  source: Source;
  runId: string;
  /** A credential issued on this run for one persona, made once and reused. */
  token(personaId: string): string;
  /** The run's own control credential, which neither mock accepts. */
  controlCredential(): string;
}

export interface PublicSourcesHarness {
  manager: MockRunManager;
  feedsMock: PublicFeedsMock;
  portalMock: ConsultationPortalMock;
  feedsUrl: string;
  portalUrl: string;
  /**
   * A run of the feeds or portal seed. `now` is T, the time the seed's day offsets are re-based to (default:
   * SIMULATION_NOW); the simulated clock is stopped at `clockNow` (default: T), so a test can read "before" a seeded date.
   */
  newRun(source: Source, now?: Date, clockNow?: Date): SourceRun;
  /** Moves a run's simulated clock; it only moves forward, as the shared clock does. */
  setNow(run: SourceRun, now: Date): void;
  /** One raw HTTP call, checked against the contract. */
  call(run: SourceRun, method: string, path: string, token: string | undefined, options?: CallOptions): Promise<Reply>;
  /** Puts a run in one of the five fault modes of the mocks, or back to `none`. */
  setFault(run: SourceRun, mode: "none" | "down" | "slow" | "throttled" | "bad_data" | "duplicate"): void;
  close(): Promise<void>;
}

export interface HarnessOptions {
  /** Shortens the 10,000 ms of the `slow` mode. */
  slowDelayMilliseconds?: number;
  retryAfterSeconds?: number;
}

export async function startPublicSources(options: HarnessOptions = {}): Promise<PublicSourcesHarness> {
  const manager = new MockRunManager();
  const feedsMock = createPublicFeedsMock({ manager, ...options });
  const portalMock = createConsultationPortalMock({ manager, ...options });
  const feeds = await feedsMock.listen(0);
  const portal = await portalMock.listen(0);
  const contracts = { feeds: contractFor(feedsContractPath), portal: contractFor(portalContractPath) };
  const urls = { feeds: feeds.url, portal: portal.url };
  const seedNames = { feeds: "sys-013", portal: "sys-023" };

  function newRun(source: Source, now: Date = SIMULATION_NOW, clockNow: Date = now): SourceRun {
    const run = manager.create(TEST_PERSONA_ID, seedNames[source], now);
    // Rate 0 stops the clock, so "now" is whatever a test sets.
    manager.setClock(run.runId, clockNow.toISOString(), 0);
    const issued = new Map<string, string>();
    return {
      source,
      runId: run.runId,
      token(personaId: string): string {
        const known = issued.get(personaId);
        if (known) return known;
        const credential = manager.issueCredential(run.runId, personaId) ?? manager.issueFixedPersonaCredential(run.runId, personaId);
        if (!credential) throw new Error(`No credential can be issued for ${personaId}`);
        issued.set(personaId, credential.credential);
        return credential.credential;
      },
      controlCredential: () => (manager.getRun(run.runId) as MockRun).credential.credential,
    };
  }

  async function call(run: SourceRun, method: string, path: string, token: string | undefined, callOptions: CallOptions = {}): Promise<Reply> {
    const headers: Record<string, string> = { "x-request-id": randomUUID() };
    if (token !== undefined) headers.authorization = `Bearer ${token}`;
    if (callOptions.body !== undefined || callOptions.rawBody !== undefined) headers["content-type"] = "application/json";
    for (const [name, value] of Object.entries(callOptions.headers ?? {})) {
      if (value === null) delete headers[name];
      else headers[name] = value;
    }
    const response = await fetch(`${urls[run.source]}${path}`, {
      method,
      headers,
      body: callOptions.rawBody ?? (callOptions.body === undefined ? undefined : JSON.stringify(callOptions.body)),
    });
    const text = await response.text();
    const reply: Reply = { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : undefined, text, contractErrors: [] };
    reply.contractErrors = contracts[run.source].errorsOf(method, path, reply);
    if (reply.contractErrors.length > 0 && !callOptions.expectContractFailure) {
      throw new Error(`${method} ${path} answered ${reply.status} and breaks the contract: ${reply.contractErrors.join("; ")}`);
    }
    return reply;
  }

  return {
    manager, feedsMock, portalMock, feedsUrl: feeds.url, portalUrl: portal.url, newRun, call,
    setNow: (run, now) => { manager.setClock(run.runId, now.toISOString(), 0); },
    setFault: (run, mode) => { manager.setFault(run.runId, mode); },
    close: async () => { await feeds.close(); await portal.close(); },
  };
}

/** The answer key reader tests use (SYN-KEY-01); it lives in tests, never in a mock. */
export function answerKeyEntry(itemId: string): { itemId: string; seededBackends: string[]; expectedConnectorResults: Array<{ test: string; expected: string }> } | undefined {
  const file = JSON.parse(readFileSync("data/synthetic/answer-key/public-sources-answer-key.json", "utf8")) as {
    entries: Array<{ itemId: string; seededBackends: string[]; expectedConnectorResults: Array<{ test: string; expected: string }> }>;
  };
  return file.entries.find((entry) => entry.itemId === itemId);
}

// ---- the contract validator (T-CTR-01) ----

interface OpenApi {
  paths: Record<string, Record<string, { responses: Record<string, ResponseNode> }>>;
  components: { responses?: Record<string, ResponseNode>; schemas: Record<string, unknown> };
}
interface ResponseNode {
  $ref?: string;
  headers?: Record<string, unknown>;
  content?: Record<string, { schema: unknown }>;
}

/** Reads one contract file and checks replies against the response the file declares for the path and status. */
function contractFor(path: string): { errorsOf(method: string, requestPath: string, reply: Reply): string[] } {
  const document = parse(readFileSync(path, "utf8")) as OpenApi;
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);

  const templateOf = (requestPath: string): string | undefined => {
    const withoutQuery = requestPath.split("?")[0];
    return Object.keys(document.paths).find((template) =>
      new RegExp(`^${template.replace(/\{[^}]+\}/g, "[^/]+")}$`).test(withoutQuery));
  };
  const resolved = (node: ResponseNode): ResponseNode =>
    node.$ref ? (document.components.responses as Record<string, ResponseNode>)[node.$ref.split("/").pop() as string] : node;

  return {
    errorsOf(method, requestPath, reply) {
      const template = templateOf(requestPath);
      const operation = template ? document.paths[template][method.toLowerCase()] : undefined;
      if (!operation) return [`the contract has no ${method} ${requestPath}`];
      const declared = operation.responses[String(reply.status)];
      if (!declared) return [`the contract declares no ${reply.status} reply`];
      const response = resolved(declared);
      const errors: string[] = [];
      if (reply.status < 400 && reply.status !== 204 && reply.headers.get("x-simulated-data") !== "SIMULATED DATA") {
        errors.push("the x-simulated-data header is missing");
      }
      const media = response.content ? Object.entries(response.content)[0] : undefined;
      if (!media) return reply.body === undefined ? errors : [...errors, "the contract declares no body"];
      if (!(reply.headers.get("content-type") ?? "").startsWith(media[0])) errors.push(`the content type is not ${media[0]}`);
      const validate = ajv.compile({ ...(media[1].schema as object), components: document.components });
      if (!validate(reply.body)) errors.push(...(validate.errors ?? []).map((error) => `${error.instancePath || "body"} ${error.message}`));
      return errors;
    },
  };
}
