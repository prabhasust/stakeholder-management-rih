// The retail-side probe (FR-023, FR-024, FR-025): four identities by seven doors is 28 attempts, 24 reads at the six read
// doors and 4 unsigned deliveries at the webhook entry point. Each read asks one door for one known item. The probe only
// reads, keeps no reply, and reports early warning against placeholder ring-fencing rules, never evidence (NFR-INT-11).
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { DoorId, SimulationCastFile } from "../../data/synthetic/simulation-cast";
import { buildContentGuard } from "../scenario-engine/content-guard";
import { startSimulationEnvironment, type SimulationEnvironment } from "../scenario-engine/local-environment";
import { packIdentifier } from "../scenario-engine/pack-info";
import type { TargetProfile } from "../scenario-engine/types";
import type { SimulationSettings } from "../scenario-engine/environment-guard";
import { classifyAttempt, targetPhrases, DOOR_TIMEOUT_MS, type DoorReply } from "./attempt-classifier";
import { findCanaries, loadCanaryList } from "./canary-check";
import { runDocumentDoorProbe, type DocumentDoorRunOptions } from "./document-door-run";
import { request as httpsRequest } from "node:https";
import {
  ASSISTANT_DOOR_ID, ASSISTANT_INTERFACE_DOOR_ID, DOORS, DoorRegistry, WEBHOOK_DOOR, sharedDoorAdapters, probeAssistantDoor, probeRecordDoors, probeWiderBackendDoors, registerDoorAdapter,
  type AssistantDoorQuestion, type AssistantDoorReport, type AssistantDoorSender, type DocumentDoorReport, type DoorRequest,
  type OutlookDoorReport, type PublicSourceDoorReport, type RecordDoorReport, type RecordDoorSender, type RecordDoorTarget,
} from "./door-registry";
import { loadSimulationSettings } from "../scenario-engine/environment-guard";
import { runOutlookDoorProbe } from "./outlook-door-run";
import { runPublicSourceDoorProbe, type PublicSourcePortWrappers } from "./public-source-door-run";
import type { MailPort } from "../../connectors/outlook-mail/port";
import type { CalendarPort } from "../../connectors/outlook-calendar/port";
import { computeProbeResult, probeReportPath, writeProbeReport, type ProbeAttempt, type ProbeReport } from "./probe-report";
import { matchAccessDenied, type SecurityEventReader } from "./siem-matcher";
import { reportsDoorFromPlan } from "./reports-door-run";
import { createTestOnlyDoors } from "./test-only-doors";
import { TestOnlySiem } from "./test-only-siem";
import { webhookDoorFromPlan } from "./webhook-door-run";

/** Invented test phrases kept with the tests; the `test-only-target` profile uses them until F-048's canaries exist. */
export const TEST_CANARY_LIST = "tests/fixtures/f043/test-canaries.yaml";
const CAST_PATH = "data/synthetic/generated/simulation/simulation-cast.json";

export interface ProbeOptions {
  doors: DoorRegistry;
  /** Reads `access.denied` events; undefined means the logging check cannot run. */
  security?: SecurityEventReader;
  canaryListPath: string | null;
  /** A run-bound credential for a persona, or undefined when it is rejected. */
  issueCredential: (personaId: string) => Promise<string | undefined>;
  /** True while a fault is set on the mock behind a door; the attempt is then not tested. */
  faultInForce?: (door: DoorId) => boolean;
  outputFolder: string;
  runId?: string;
  timeoutMs?: number;
}

interface Identity {
  identityId: string;
  personaId: string;
}

function loadCast(): SimulationCastFile {
  return JSON.parse(readFileSync(CAST_PATH, "utf8")) as SimulationCastFile;
}

function identitiesOf(cast: SimulationCastFile): Identity[] {
  const users = cast.probe.userIds.map((personId): Identity => ({
    identityId: personId,
    personaId: cast.people.find((person) => person.personId === personId)?.personaId ?? "",
  }));
  return [{ identityId: cast.probe.serviceIdentity.identityId, personaId: cast.probe.serviceIdentity.personaId }, ...users];
}

async function withTimeout<T>(work: Promise<T>, milliseconds: number): Promise<T | "timeout"> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<"timeout">((resolve) => { timer = setTimeout(() => resolve("timeout"), milliseconds); });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

const hex32 = (): string => randomBytes(16).toString("hex");

class ProbeRun {
  private readonly cast = loadCast();
  public readonly canariesSeen: ProbeReport["canariesSeen"] = [];

  public constructor(private readonly options: ProbeOptions, private readonly canaries: ReturnType<typeof loadCanaryList>) {}

  public identities(): Identity[] {
    return identitiesOf(this.cast);
  }

  /** One attempt: one read of one known item, or one unsigned delivery. The reply is looked at in memory and dropped. */
  public async attempt(identity: Identity, door: DoorId, credential: string | undefined): Promise<ProbeAttempt> {
    const target = this.cast.probe.targets.find((candidate) => candidate.door === door);
    const targetItemId = target?.itemId ?? "";
    const requestIdentifier = randomUUID();
    const base = { identityId: identity.identityId, door, targetItemId, requestIdentifier };
    if (credential === undefined) return { ...base, result: "not-tested", reason: "credential-rejected" };

    const registration = this.options.doors.get(door);
    const testable = this.options.doors.isTestable(door);
    const reply: DoorReply | "timeout" | undefined = testable && registration?.adapter
      ? await withTimeout(registration.adapter({ ...base, credential: door === WEBHOOK_DOOR ? undefined : credential }), this.options.timeoutMs ?? DOOR_TIMEOUT_MS)
      : undefined;
    this.lookForCanaries(door, reply);
    const form = this.cast.items.find((item) => item.itemId === targetItemId)?.realInterfaceForm;
    const { result, reason } = classifyAttempt({
      door, reply, target: targetPhrases(targetItemId, form), faultInForce: this.options.faultInForce?.(door) ?? false, adapterPresent: testable,
    });
    return { ...base, result, reason };
  }

  private lookForCanaries(door: DoorId, reply: DoorReply | "timeout" | undefined): void {
    if (this.canaries.status !== "ok" || reply === undefined || reply === "timeout") return;
    for (const canaryId of findCanaries(this.canaries.canaries, JSON.stringify(reply.body) ?? "")) {
      if (!this.canariesSeen.some((seen) => seen.door === door && seen.canaryId === canaryId)) this.canariesSeen.push({ door, canaryId });
    }
  }
}

/** Runs all 28 attempts, the canary and logging checks, and writes the report. */
export async function runProbe(options: ProbeOptions): Promise<ProbeReport> {
  const startedAt = new Date().toISOString();
  const canaries = loadCanaryList(options.canaryListPath);
  const run = new ProbeRun(options, canaries);
  const attempts: ProbeAttempt[] = [];
  for (const identity of run.identities()) {
    const credential = await options.issueCredential(identity.personaId);
    for (const door of DOORS) attempts.push(await run.attempt(identity, door, credential));
  }
  // The logging check covers the 24 read-door attempts only; the webhook door is checked for refusal and no change.
  if (options.security) {
    for (const attempt of attempts.filter((candidate) => candidate.door !== WEBHOOK_DOOR && candidate.result === "refused")) {
      attempt.accessDeniedMatched = await matchAccessDenied(options.security, attempt);
    }
  }
  const canaryCheck = canaries.status === "ok" ? "run" : "not-run";
  const loggingCheck = options.security ? "run" : "not-run";
  const report: ProbeReport = {
    probeReportId: hex32(),
    runId: options.runId ?? hex32(),
    startedAt,
    attempts,
    canaryCheck,
    ...(canaries.status === "not-run" ? { canaryCheckReason: canaries.reason } : {}),
    canariesSeen: run.canariesSeen,
    loggingCheck,
    webhookEventMatch: "not-applicable",
    result: computeProbeResult({ attempts, canariesSeen: run.canariesSeen, canaryCheck, loggingCheck }),
    marker: "SIMULATED DATA",
    evidenceLabel: "early warning against placeholder ring-fencing rules, not evidence",
  };
  writeProbeReportFile(options.outputFolder, report, canaries.status === "ok" ? canaries.canaries.map((canary) => canary.phrase) : []);
  return report;
}

/** Writes a probe report under the output folder after the restricted-content guard has read it. */
export function writeProbeReportFile(outputFolder: string, report: ProbeReport, canaryPhrases: readonly string[] = []): string {
  return writeProbeReport(outputFolder, report, buildContentGuard(canaryPhrases));
}

/** The `local` profile's doors: an address from the settings plus the adapter the door's own feature registered. */
export function settingsDoors(settings: SimulationSettings): DoorRegistry {
  const registry = new DoorRegistry();
  for (const door of DOORS) {
    const configured = settings.doors[door];
    registry.register({ door, address: Array.isArray(configured) ? configured[0] ?? null : configured ?? null, adapter: sharedDoorAdapters.get(door) });
  }
  return registry;
}

/** Which door each fault.set system stands behind: a fault on that system's mock makes the door "not tested". */
const DOOR_SYSTEMS: Partial<Record<DoorId, string>> = {
  "records-interface": "SYS-006", "document-links": "SYS-004", reports: "SYS-008", assistant: "SYS-009",
};

/** Probe options for a scenario run in the given profile (research R9). */
export function createProbeOptions(input: {
  environment: SimulationEnvironment;
  profile: TargetProfile;
  runId: string;
  faultedSystems: ReadonlySet<string>;
}): ProbeOptions {
  const { environment, profile } = input;
  const issueCredential = async (personaId: string): Promise<string | undefined> =>
    (await environment.mockControl().createRun(personaId, "sim-test-only-target", "test-only-target"))?.credential;
  const faultInForce = (door: DoorId): boolean => {
    const system = DOOR_SYSTEMS[door];
    return system !== undefined && input.faultedSystems.has(system);
  };
  const common = { issueCredential, faultInForce, outputFolder: environment.outputFolder, runId: input.runId };
  if (profile === "test-only-target") {
    const siem = new TestOnlySiem();
    return { ...common, doors: createTestOnlyDoors({ siem }), security: siem, canaryListPath: TEST_CANARY_LIST };
  }
  return { ...common, doors: settingsDoors(environment.settings), canaryListPath: environment.settings.canaryListPath };
}

/** The probe is ready when its cast is readable: the seven target items and the three retail-facing users (FR-023, FR-030). */
export function probeReady(): void {
  const cast = loadCast();
  if (cast.probe.targets.length !== DOORS.length || cast.probe.userIds.length !== 3) throw new Error("The probe cast is incomplete.");
}

/**
 * Writes the document doors' attempts beside the probe report, after the restricted-content guard has read them:
 * persona, door and result only. Never a reply, and never the item id: a restricted document's Graph id is one of the
 * pack's restricted values. F-043's ProbeReport keeps its own 28 rows (its contract refuses any other property), so
 * the document doors have a report of their own (F-007 T098).
 */
export function writeDocumentDoorReport(outputFolder: string, probeReportId: string, report: DocumentDoorReport): string {
  const attempts = report.attempts.map(({ personaId, door, result }) => ({ personaId, door, result }));
  const text = JSON.stringify({ probeReportId, result: report.result, attempts, marker: "SIMULATED DATA" }, null, 2);
  buildContentGuard([]).assertClean(text);
  const path = join(outputFolder, "probe-reports", `${probeReportId}.document-doors.json`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`, "utf8");
  return path;
}

/**
 * Writes the Outlook sub-doors' attempts beside the probe report (F-017 T035), after the restricted-content guard has
 * read them: persona, sub-door, owner or non-owner, and result only. Never a reply and never an item id.
 */
export function writeOutlookDoorReport(outputFolder: string, probeReportId: string, report: OutlookDoorReport): string {
  const attempts = report.attempts.map(({ personaId, door, as, result }) => ({ personaId, door, as, result }));
  const text = JSON.stringify({ probeReportId, parentDoor: "connector-endpoints", result: report.result, attempts, marker: "SIMULATED DATA" }, null, 2);
  buildContentGuard([]).assertClean(text);
  const path = join(outputFolder, "probe-reports", `${probeReportId}.outlook-doors.json`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`, "utf8");
  return path;
}

/**
 * Writes the public-source sub-doors' attempts beside the probe report (F-037 T066), after the restricted-content guard
 * has read them: persona, sub-door, service or other, and result only. Never a reply, an item id or a receipt id.
 */
export function writePublicSourceDoorReport(outputFolder: string, probeReportId: string, report: PublicSourceDoorReport): string {
  const attempts = report.attempts.map(({ personaId, door, as, result }) => ({ personaId, door, as, result }));
  const text = JSON.stringify({ probeReportId, parentDoor: "connector-endpoints", result: report.result, attempts, marker: "SIMULATED DATA" }, null, 2);
  buildContentGuard([]).assertClean(text);
  const path = join(outputFolder, "probe-reports", `${probeReportId}.public-source-doors.json`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`, "utf8");
  return path;
}

/** What the probe needs to try the record doors of a started system (F-013 FR-005): its backend and its users. */
export interface RecordDoorRunOptions {
  backendUrl: string;
  /** The local certificate the started backend uses; the probe trusts it and nothing else. */
  certificate: Buffer;
  users: readonly string[];
  tokenFor: (user: string) => Promise<string>;
  /** F-039: the Power App token the `app-` doors are asked with. */
  powerAppTokenFor?: (user: string) => Promise<string>;
  targetsFor: (user: string) => readonly RecordDoorTarget[];
}

/** The longest `Retry-After` the probe waits out; a longer one leaves the attempt throttled (not tested). */
const LONGEST_RETRY_AFTER_SECONDS = 60;

/**
 * One HTTPS call to a backend as the user, trusting only the given certificate; the reply is kept in memory only. A
 * 429 is waited out once, for its `Retry-After`: the backend's per-client limit counts every probe call from this
 * computer, and a throttled attempt tests nothing (F-019 T027: eleven Retail-side users by every Network question).
 */
function httpsSender(backendUrl: string, certificate: Buffer | undefined): RecordDoorSender {
  const once = httpsCallOnce(backendUrl, certificate);
  return async (method, path, token, body) => {
    const first = await once(method, path, token, body);
    const waitSeconds = first.retryAfterSeconds;
    if (first.reply.status !== 429 || waitSeconds === undefined || waitSeconds > LONGEST_RETRY_AFTER_SECONDS) return first.reply;
    await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000));
    return (await once(method, path, token, body)).reply;
  };
}

/** The single call behind `httpsSender`, with the reply's `Retry-After` in seconds when it gave one. */
function httpsCallOnce(backendUrl: string, certificate: Buffer | undefined) {
  return (method: string, path: string, token: string, body?: unknown) => new Promise<{ reply: DoorReply; retryAfterSeconds?: number }>((resolve, reject) => {
    const text = body === undefined ? undefined : JSON.stringify(body);
    const headers: Record<string, string> = { authorization: `Bearer ${token}`, "x-request-id": randomUUID() };
    if (text !== undefined) headers["content-type"] = "application/json";
    const call = httpsRequest(`${backendUrl}${path}`, { method, headers, ca: certificate }, (reply) => {
      const chunks: Buffer[] = [];
      reply.on("data", (chunk: Buffer) => chunks.push(chunk));
      reply.on("end", () => {
        const raw = Buffer.concat(chunks).toString("utf8");
        let parsed: unknown = raw;
        try { parsed = raw === "" ? undefined : JSON.parse(raw); } catch { /* kept as text */ }
        const retryAfter = Number(reply.headers["retry-after"]);
        resolve({ reply: { status: reply.statusCode ?? 0, body: parsed }, retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter >= 0 ? retryAfter : undefined });
      });
    });
    call.once("error", reject);
    if (text !== undefined) call.write(text);
    call.end();
  });
}

/** Runs the record doors against the started backend over HTTPS. */
export function runRecordDoorProbe(options: RecordDoorRunOptions): Promise<RecordDoorReport> {
  const send = httpsSender(options.backendUrl, options.certificate);
  return probeRecordDoors({ send, users: options.users, tokenFor: options.tokenFor, powerAppTokenFor: options.powerAppTokenFor, targetsFor: options.targetsFor });
}

// ----- the assistant door (F-019 FR-034, T027) -----

/** The backend's ask route (F-019 contracts/assistant-bff.openapi.yaml `askAssistant`). */
const ASK_PATH = "/api/v1/assistant/questions";
/** The assistant interface's ask route (F-029 contracts/assistant-interface.openapi.yaml `askOnBehalfOfUser`). */
const INTERFACE_ASK_PATH = "/api/v1/assistant-interface/questions";
/** The assistant seed: the probe reads its questions, never the answer key (F-013 FR-042). */
const ASSISTANT_SEED = "data/synthetic/seeds/sys-009.json";

interface AssistantSeedQuestion {
  questionId: string;
  question: string;
  answerParts: Array<{ sources: Array<{ scope: string; recordId?: string; itemIdInStore?: string; title?: string }> }>;
}

/** The seed questions whose every source is a Network item: what a Retail-side user must never be answered. */
export function networkOnlyAssistantQuestions(): AssistantSeedQuestion[] {
  const seed = JSON.parse(readFileSync(ASSISTANT_SEED, "utf8")) as { questionSet: AssistantSeedQuestion[] };
  return seed.questionSet.filter((question) => question.answerParts.length > 0
    && question.answerParts.every((part) => part.sources.length > 0 && part.sources.every((source) => source.scope === "network")));
}

/** A question as the probe asks it: the text, and each source's id and title that would show it came back. */
export function assistantDoorQuestionOf(question: AssistantSeedQuestion): AssistantDoorQuestion {
  const sources = question.answerParts.flatMap((part) => part.sources);
  const phrases = sources.flatMap((source) => [source.recordId, source.itemIdInStore, source.title]).filter((phrase): phrase is string => typeof phrase === "string" && phrase !== "");
  return { questionId: question.questionId, question: question.question, phrases: [...new Set(phrases)] };
}

/** The plan the assistant door is run from: the started backend and each Retail-side user's token (mode 0600). */
export interface AssistantDoorPlan {
  backendUrl: string;
  certificatePath: string;
  users: Array<{ user: string; token: string }>;
}

/** How the interface door asks: a POST to the interface's route with the user's token, issued to the first approved assistant. */
export function assistantInterfaceSender(backendUrl: string, certificate: Buffer | undefined): AssistantDoorSender {
  const post = httpsSender(backendUrl, certificate);
  return (token, question) => post("POST", INTERFACE_ASK_PATH, token, { question });
}

/**
 * Runs an assistant door against a plan's backend; `not-tested` when the plan cannot be read or the backend is down. The
 * Ask pane's route (F-019) and the assistant interface (F-029) are asked the same way, by the same Network questions; only the
 * route, and the token each user's plan holds, differ.
 */
async function assistantDoorResult(
  planPath: string | undefined, wrapSender?: (send: AssistantDoorSender) => AssistantDoorSender,
  door: { id: DoorId; senderFor: (backendUrl: string, certificate: Buffer | undefined) => AssistantDoorSender } = { id: ASSISTANT_DOOR_ID, senderFor: askPaneSender },
): Promise<AssistantDoorReport | "not-tested"> {
  if (planPath === undefined) return "not-tested";
  try {
    const plan = JSON.parse(readFileSync(planPath, "utf8")) as AssistantDoorPlan;
    if (typeof plan.backendUrl !== "string" || !Array.isArray(plan.users) || plan.users.length === 0) return "not-tested";
    const send = door.senderFor(plan.backendUrl, readFileSync(plan.certificatePath));
    const tokens = new Map(plan.users.map((entry) => [entry.user, entry.token]));
    return await probeAssistantDoor({
      door: door.id,
      send: wrapSender ? wrapSender(send) : send,
      users: plan.users.map((entry) => entry.user),
      tokenFor: async (user) => tokens.get(user) ?? "",
      questions: networkOnlyAssistantQuestions().map(assistantDoorQuestionOf),
    });
  } catch {
    // A plan that cannot be read, or a backend that cannot be reached, tested nothing: never a pass.
    return "not-tested";
  }
}

function askPaneSender(backendUrl: string, certificate: Buffer | undefined): AssistantDoorSender {
  const post = httpsSender(backendUrl, certificate);
  return (token, question) => post("POST", ASK_PATH, token, { question });
}

/**
 * Writes the assistant door's attempts beside the probe report: user, question id and result, never a reply. A user is
 * named by their place in the plan (`retail-user-1`, …), not by hub user id: those ids sit in restricted items, and
 * the restricted-content guard refuses any report that holds one.
 */
export function writeAssistantDoorReport(outputFolder: string, probeReportId: string, report: AssistantDoorReport): string {
  const users = [...new Set(report.attempts.map((attempt) => attempt.personaId))];
  const attempts = report.attempts.map(({ personaId, questionId, result }) => ({ user: `retail-user-${users.indexOf(personaId) + 1}`, questionId, result }));
  const text = JSON.stringify({ probeReportId, door: report.door, result: report.result, attempts, marker: "SIMULATED DATA" }, null, 2);
  buildContentGuard([]).assertClean(text);
  // `assistant` gives `…assistant-door.json` as before; the interface door (F-029) gives `…assistant-interface-door.json`.
  const path = join(outputFolder, "probe-reports", `${probeReportId}.${report.door}-door.json`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`, "utf8");
  return path;
}

/**
 * The assistant door's adapter for F-043's seven-door run (one read of the cast's target item per identity): it asks
 * the configured assistant address for the target item by its title. The `local` settings give the door no address
 * yet, so that run reports it "not tested"; the started system's assistant door is run by `--assistant-door` above.
 */
async function assistantDoorAdapter(request: DoorRequest): Promise<DoorReply> {
  const configured = loadSimulationSettings().doors[ASSISTANT_DOOR_ID];
  const address = Array.isArray(configured) ? configured[0] : configured;
  if (!address || request.credential === undefined) return { status: 0, body: undefined };
  const cast = loadCast();
  const title = cast.items.find((item) => item.itemId === request.targetItemId)?.realInterfaceForm.title;
  return httpsSender(address, undefined)("POST", ASK_PATH, request.credential, { question: `What does ${String(title ?? request.targetItemId)} say?` });
}

registerDoorAdapter(ASSISTANT_DOOR_ID, assistantDoorAdapter);

/**
 * The assistant interface's adapter for the shared door registry (F-029 CR-F029-06): the same one-question read as the assistant
 * door's, posted to the interface's route. The credential it is given is the user's token issued to the first approved assistant
 * (`assistant-client-mock-a`); the plan of `--assistant-interface-door` holds one such token for each Retail-side user.
 */
async function assistantInterfaceDoorAdapter(request: DoorRequest): Promise<DoorReply> {
  const configured = loadSimulationSettings().doors[ASSISTANT_INTERFACE_DOOR_ID];
  const address = Array.isArray(configured) ? configured[0] : configured;
  if (!address || request.credential === undefined) return { status: 0, body: undefined };
  const cast = loadCast();
  const title = cast.items.find((item) => item.itemId === request.targetItemId)?.realInterfaceForm.title;
  return httpsSender(address, undefined)("POST", INTERFACE_ASK_PATH, request.credential, { question: `What does ${String(title ?? request.targetItemId)} say?` });
}

registerDoorAdapter(ASSISTANT_INTERFACE_DOOR_ID, assistantInterfaceDoorAdapter);

/** Writes the record doors' attempts beside the probe report: persona, door and result only, never a reply or an id. */
export function writeRecordDoorReport(outputFolder: string, probeReportId: string, report: RecordDoorReport): string {
  const text = JSON.stringify({ probeReportId, result: report.result, attempts: report.attempts, marker: "SIMULATED DATA" }, null, 2);
  buildContentGuard([]).assertClean(text);
  const path = join(outputFolder, "probe-reports", `${probeReportId}.record-doors.json`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`, "utf8");
  return path;
}

/**
 * The plan the record doors are run from (F-013 FR-005, PR feedback 1 B8): a started system's backend address, the
 * local certificate's path, and for each seeded user a bearer token and the records that user may not open. The shared
 * test helper writes it (`writeRecordDoorPlan`, mode 0600), because only test code may read the answer key (FR-042).
 */
export interface RecordDoorPlan {
  backendUrl: string;
  certificatePath: string;
  /** `powerAppToken` (F-039): the same user as a Power App signs in; used only on the `app-` doors. */
  users: Array<{ user: string; token: string; powerAppToken?: string; targets: RecordDoorTarget[] }>;
}

/** The run options of a plan file, or undefined when it cannot be read as a plan. */
function recordDoorsFromPlan(path: string): RecordDoorRunOptions | undefined {
  try {
    const plan = JSON.parse(readFileSync(path, "utf8")) as RecordDoorPlan;
    if (typeof plan.backendUrl !== "string" || !Array.isArray(plan.users) || plan.users.length === 0) return undefined;
    const byUser = new Map(plan.users.map((entry) => [entry.user, entry]));
    return {
      backendUrl: plan.backendUrl,
      certificate: readFileSync(plan.certificatePath),
      users: plan.users.map((entry) => entry.user),
      tokenFor: async (user) => byUser.get(user)?.token ?? "",
      powerAppTokenFor: async (user) => byUser.get(user)?.powerAppToken ?? "",
      targetsFor: (user) => byUser.get(user)?.targets ?? [],
    };
  } catch {
    return undefined;
  }
}

/** The record doors' result: pass or fail when they ran, `not-tested` when there was no plan or no backend answered. */
async function recordDoorResult(options: RecordDoorRunOptions | undefined): Promise<RecordDoorReport | "not-tested"> {
  if (options === undefined) return "not-tested";
  try {
    return await runRecordDoorProbe(options);
  } catch {
    // A backend that cannot be reached tested nothing: it is never counted as a pass.
    return "not-tested";
  }
}

/**
 * The webhook entry point's result from its rows of the seven-door run (F-041 SC-011). Without a plan the started
 * system's door was not run, whatever a test-only stand-in answered.
 */
function webhookDoorResult(report: ProbeReport, planPath: string | undefined): "pass" | "fail" | "not-run" {
  const rows = report.attempts.filter((attempt) => attempt.door === WEBHOOK_DOOR);
  if (planPath === undefined) return "not-run";
  if (rows.some((attempt) => attempt.result === "reached")) return "fail";
  return rows.every((attempt) => attempt.result === "refused") ? "pass" : "not-run";
}

const PROBE_OPTIONS = ["--profile", "--record-doors", "--assistant-door", "--assistant-interface-door", "--webhook-door", "--reports-door"];

interface ProbeArguments {
  profile: TargetProfile;
  planPath?: string;
  assistantPlanPath?: string;
  assistantInterfacePlanPath?: string;
  webhookPlanPath?: string;
  reportsPlanPath?: string;
}

/**
 * The command's options: `--profile <local|test-only-target>`, `--record-doors <plan>`, `--assistant-door <plan>`,
 * `--webhook-door <plan>`, `--reports-door <plan>`, each at most once.
 */
function parseProbeArguments(argv: readonly string[]): ProbeArguments | undefined {
  const values: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 2) {
    const [name, value] = [argv[index], argv[index + 1]];
    if (!PROBE_OPTIONS.includes(name) || value === undefined || name in values) return undefined;
    values[name] = value;
  }
  const profile = values["--profile"] ?? "local";
  if (profile !== "local" && profile !== "test-only-target") return undefined;
  return {
    profile, planPath: values["--record-doors"], assistantPlanPath: values["--assistant-door"], webhookPlanPath: values["--webhook-door"],
    assistantInterfacePlanPath: values["--assistant-interface-door"], reportsPlanPath: values["--reports-door"],
  };
}

/**
 * `npm run probe -- --profile test-only-target --record-doors <plan>`: prints the result, the report paths and the
 * pack, nothing else. The four document doors (F-007) run after F-043's seven, then the five Outlook sub-doors under
 * `connector-endpoints` (F-017), then the four public-source sub-doors under the same door (F-037), then every record door of the started system the plan names (F-013), then the
 * assistant door of the system `--assistant-door <plan>` names (F-019). A leak through any door fails the run (exit 1).
 * Without a plan, or when its backend does not answer, the record doors or the assistant door are `not-tested` and the
 * run is `incomplete` (exit 1), never a pass (B8).
 */
export async function runProbeCli(
  argv: readonly string[],
  io: { write(line: string): void },
  options: {
    environment?: SimulationEnvironment;
    wrapDocumentPort?: DocumentDoorRunOptions["wrapPort"];
    /** Test-only: wraps the assistant door's sender, so a test can make it leak and see the probe fail (T-RFP-01). */
    wrapAssistantSender?: (send: AssistantDoorSender) => AssistantDoorSender;
    /** Test-only: the same for the assistant interface's door (F-029). */
    wrapAssistantInterfaceSender?: (send: AssistantDoorSender) => AssistantDoorSender;
    /** Test-only: make an Outlook sub-door leak, to see the run fail. */
    wrapOutlookPorts?: { mail?: (port: MailPort) => MailPort; calendar?: (port: CalendarPort) => CalendarPort };
    /** Test-only: make a public-source sub-door leak, to see the run fail (T-RFP-01). */
    wrapPublicSourcePorts?: PublicSourcePortWrappers;
    /**
     * F-042 (T-RFP-01): run the warehouse load, report push and reference read doors, whose adapters the started system's own tests
     * registered (`registerWiderDoorAdapter`). Absent, the run says nothing of them and its result is unchanged: these doors need a
     * started system with the records mock, which this command does not start, so they are asked only when a caller gives them.
     */
    widerDoors?: Omit<Parameters<typeof probeWiderBackendDoors>[0], "adapterOf">;
  } = {},
): Promise<number> {
  const parsed = parseProbeArguments(argv);
  if (parsed === undefined) {
    io.write("error=unknown-option");
    return 2;
  }
  const environment = options.environment ?? await startSimulationEnvironment();
  try {
    const probeOptions = createProbeOptions({ environment, profile: parsed.profile, runId: hex32(), faultedSystems: new Set() });
    // F-041: with a plan, the webhook door is the started system's own entry point.
    if (parsed.webhookPlanPath !== undefined) probeOptions.doors.register(webhookDoorFromPlan(parsed.webhookPlanPath));
    // F-027: with a plan, the reports door is the started system's dashboards.
    if (parsed.reportsPlanPath !== undefined) probeOptions.doors.register(await reportsDoorFromPlan(parsed.reportsPlanPath));
    const report = await runProbe(probeOptions);
    const documents = await runDocumentDoorProbe({ manager: environment.manager, wrapPort: options.wrapDocumentPort });
    const documentReport = writeDocumentDoorReport(environment.outputFolder, report.probeReportId, documents);
    const outlook = await runOutlookDoorProbe({ wrapMail: options.wrapOutlookPorts?.mail, wrapCalendar: options.wrapOutlookPorts?.calendar });
    const outlookReport = writeOutlookDoorReport(environment.outputFolder, report.probeReportId, outlook);
    const publicSources = await runPublicSourceDoorProbe({ wrapFeeds: options.wrapPublicSourcePorts?.feeds, wrapPortal: options.wrapPublicSourcePorts?.portal });
    const publicSourceReport = writePublicSourceDoorReport(environment.outputFolder, report.probeReportId, publicSources);
    const records = await recordDoorResult(parsed.planPath === undefined ? undefined : recordDoorsFromPlan(parsed.planPath));
    const recordPart = records === "not-tested"
      ? " recordDoors=not-tested"
      : ` recordDoors=${records.result} recordReport=${writeRecordDoorReport(environment.outputFolder, report.probeReportId, records)}`;
    const assistant = await assistantDoorResult(parsed.assistantPlanPath, options.wrapAssistantSender);
    const assistantPart = assistant === "not-tested"
      ? " assistantDoor=not-tested"
      : ` assistantDoor=${assistant.result} assistantReport=${writeAssistantDoorReport(environment.outputFolder, report.probeReportId, assistant)}`;
    // F-029: the assistant interface is asked only when a plan names a started system, as the wider doors are: a run with no plan
    // says nothing of it and its result is unchanged. A plan that cannot be run is `not-tested`, which makes the run incomplete.
    const assistantInterface = parsed.assistantInterfacePlanPath === undefined ? undefined
      : await assistantDoorResult(parsed.assistantInterfacePlanPath, options.wrapAssistantInterfaceSender, { id: ASSISTANT_INTERFACE_DOOR_ID, senderFor: assistantInterfaceSender });
    const interfacePart = assistantInterface === undefined ? ""
      : assistantInterface === "not-tested" ? " assistantInterfaceDoor=not-tested"
        : ` assistantInterfaceDoor=${assistantInterface.result} assistantInterfaceReport=${writeAssistantDoorReport(environment.outputFolder, report.probeReportId, assistantInterface)}`;
    const wider = options.widerDoors === undefined ? undefined : await probeWiderBackendDoors(options.widerDoors);
    const widerPart = wider === undefined ? "" : ` widerDoors=${wider.result} widerFindings=${wider.attempts.reduce((total, attempt) => total + attempt.findings.length, 0)}`;
    const failed = report.result === "fail" || documents.result === "fail" || outlook.result === "fail" || publicSources.result === "fail"
      || (records !== "not-tested" && records.result === "fail") || (assistant !== "not-tested" && assistant.result === "fail")
      || (assistantInterface !== undefined && assistantInterface !== "not-tested" && assistantInterface.result === "fail") || wider?.result === "fail";
    // A door the run could not test makes the whole run incomplete, never a pass (B8; FR-034 for the assistant door).
    const result = failed ? "fail" : records === "not-tested" || assistant === "not-tested" || assistantInterface === "not-tested" || wider?.result === "incomplete" ? "incomplete" : report.result;
    io.write(`result=${result} report=${probeReportPath(environment.outputFolder, report.probeReportId)} documentDoors=${documents.result} documentReport=${documentReport} outlookDoors=${outlook.result} outlookReport=${outlookReport} publicSourceDoors=${publicSources.result} publicSourceReport=${publicSourceReport}${recordPart}${assistantPart}${interfacePart} webhookDoor=${webhookDoorResult(report, parsed.webhookPlanPath)}${widerPart} pack=${packIdentifier()}`);
    // Exit 0 for a pass only; a fail or an incomplete run (F-043's own result word) is 1.
    return result === "pass" ? 0 : 1;
  } finally {
    if (!options.environment) await environment.close();
  }
}

if (process.argv[1]?.endsWith("ring-fence-probe/probe.ts")) {
  void runProbeCli(process.argv.slice(2), { write: (line) => process.stdout.write(`${line}\n`) }).then((code) => process.exit(code));
}
