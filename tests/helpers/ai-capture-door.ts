// What the F-020 request-side tests (T026 to T032, T084) share: starting the system the way the proposal door needs it,
// calling `requestCaptureProposal` over HTTP as a seeded user, turning a shown value into the form the answer key holds,
// and reading what the hub wrote down (log rows, AI query entries, the assistant mock's calls). Expected values come from
// the answer key through `tests/support/ai-capture-pack.ts`, never from what the door returns. Test code only.
import { randomUUID } from "node:crypto";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createAiLogWriterCallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { aiTestUsers, loadAiCaptureInput } from "../../data/synthetic/ai-capture-cases";
import { aiKey, captureRowsById, proposalsOfSeed, type AiKeyCase, type AiPerUser } from "../support/ai-capture-pack";
import { captureUserOn, storedItemsOf } from "../support/capture-calls";
import { ENGAGER01, matchingAs, originOf, runOverHttp } from "../support/capture-matching";
import { rowsOf } from "../support/register-pack";
import { callHub, aiQueryEntries, aiQueryEvents, mockCalls } from "./assistant-ask";
import { U4 as HUB_ADMINISTRATOR } from "./assistant-key";
import { dereference } from "./openapi-refs";
import { callBackend, type DoorReply } from "./record-doors";
import { startSystem, type StartedSystem, type SystemOptions } from "./started-system";

export const AI_BFF_CONTRACT = "specs/020-ai-capture-inbound/contracts/ai-capture-bff.openapi.yaml";
export const START_LIMIT = 300_000;

export const proposalPath = (itemId: string): string => `/api/v1/capture/items/${itemId}/proposal`;

// --- who is who ------------------------------------------------------------------------------------------

type UserName = "U1" | "U2" | "U3" | "U4" | "U5" | "U6";
let users: Record<UserName, string> | undefined;

/** The six users of DEC-F020-13 as hub user ids (the generator's own choice, written down in the capture plan). */
export function aiUsers(): Record<UserName, string> {
  users ??= aiTestUsers(loadAiCaptureInput()) as Record<UserName, string>;
  return users;
}

/** A second engager in the network scope, who holds no AI case of his own (EVO-007). */
export const OTHER_ENGAGER = ENGAGER01;

// --- the answer key ------------------------------------------------------------------------------------

/** The key's entry for one case, found by its full id (`CAP-C37`, `CAP-C35-2`). A missing case fails the test. */
export function keyCase(caseId: string): AiKeyCase {
  const found = aiKey().cases.find((entry) => entry.caseId === caseId);
  if (!found) throw new Error(`The AI capture answer key has no case ${caseId}.`);
  return found;
}

export const keyCasesStartingWith = (prefix: string): AiKeyCase[] => aiKey().cases.filter((entry) => entry.caseId.startsWith(prefix));

/** What the key says one user is shown for a case. */
export function expectedFor(caseId: string, hubUserId: string): AiPerUser {
  const found = keyCase(caseId).perUser.find((entry) => entry.hubUserId === hubUserId);
  if (!found) throw new Error(`The key holds no expectation of ${caseId} for ${hubUserId}.`);
  return found;
}

/** The item of a case that its owner holds: the key's `itemIds` are capture item rows of the records seed. */
export function itemOwnedBy(caseId: string, hubUserId: string): string {
  const rows = captureRowsById();
  const found = keyCase(caseId).itemIds.find((itemId) => String(rows.get(itemId)?._srih_user_value) === hubUserId);
  if (!found) throw new Error(`${hubUserId} owns no item of ${caseId}.`);
  return found;
}

/** The stored source reference of a seeded item (a Graph message or event id). */
export const referenceOf = (itemId: string): string => String(captureRowsById().get(itemId)?.srih_sourcereference);

/** The seeded topics: the taxonomy of the pack, with the one that is no longer active (`TOP-OLD`). */
export const topicIds = (active: boolean): string[] => rowsOf("srih_topics").filter((row) => row.srih_active === active).map((row) => String(row.srih_topicid));

// --- scripting the assistant's reply -------------------------------------------------------------------

type Reply = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a scripted reply is edited freely by each test

/** The reply the seed scripts for a case, as a copy a test may change. */
export function seedReplyOf(caseId: string): Reply {
  const entry = proposalsOfSeed().find((candidate) => candidate.caseId === caseId);
  if (!entry) throw new Error(`The assistant seed scripts no reply for ${caseId}.`);
  return structuredClone(entry.reply) as Reply;
}

/** Makes the assistant mock answer this case with the seed's reply, changed by `change` (the reply a test needs, never the seed's). */
export function scriptReply(system: StartedSystem, caseId: string, change: (reply: Reply) => Reply | void): void {
  const reply = seedReplyOf(caseId);
  system.assistant.mock.overrideCaptureReply(system.assistant.runId, { caseId, reply: change(reply) ?? reply });
}

/** Writes a text with every occurrence of one id replaced by another: a reply naming a made-up person instead of a real one. */
export function withIdReplaced<T>(value: T, from: string, to: string): T {
  return JSON.parse(JSON.stringify(value).split(from).join(to)) as T;
}

/**
 * A proposal reply without the parts that differ on every call (its request id and the value ids), to compare two replies.
 * The values are also put in one fixed order: the view lists the values of a field by row id (`inViewOrder`), and a row id is made
 * from the request id, so two requests may list the same values in a different order. Which values, not their order, is what is compared.
 */
export function withoutCallIds(body: Record<string, any>): unknown { // eslint-disable-line @typescript-eslint/no-explicit-any
  const { requestId: _requestId, values, ...rest } = body;
  const withoutIds = (values as Array<Record<string, unknown>>).map(({ valueId: _valueId, ...value }) => value);
  return { ...rest, values: withoutIds.sort((a, b) => canonical(a).localeCompare(canonical(b))) };
}

/** Gives another user a copy of a seeded email and has them save it: an item of their own for a case the pack gives one user. */
export async function copyItemTo(system: StartedSystem, caseId: string, from: string, to: string): Promise<string> {
  const reference = referenceOf(itemOwnedBy(caseId, from));
  system.copyMailMessage(from, to, reference);
  const saved = await (await captureUserOn(system, to)).save(reference);
  if (typeof saved.body?.itemId !== "string") throw new Error(`The copy was not saved: ${saved.status} ${saved.text}`);
  return saved.body.itemId;
}

// --- starting and preparing the system -------------------------------------------------------------

/**
 * The started system as the proposal tests need it: calendar matching can be switched on (spec A-02). `options` may add
 * what a fault test needs: a shorter attempt limit for the assistant, or a profile with a low request limit.
 */
export function startAiCaptureSystem(options: Pick<SystemOptions, "assistantHarness" | "profilePath"> = {}): Promise<StartedSystem> {
  return startSystem({ write: () => undefined, calendarMatchingTestSwitch: true, ...options });
}

/** An item that calendar matching offered (origin `matched`) to the owner, who has opted in: the one kind opting out stops (P-07). */
export async function matchedMeetingItem(system: StartedSystem, ownerId: string): Promise<string> {
  // The pack saved the owner's meetings as items already, and matching offers a meeting only once: take those away first.
  for (const row of storedItemsOf(system, ownerId)) {
    if (row.srih_sourcetype === "calendar-event") system.records.removeRow("srih_captureitems", String(row.srih_captureitemid));
  }
  const run = await runOverHttp(system, ownerId);
  if (run.status !== 200) throw new Error(`Calendar matching did not run: ${run.status} ${run.text}`);
  const matched = storedItemsOf(system, ownerId).find((row) => originOf(row) === "matched");
  if (!matched) throw new Error("Calendar matching offered the owner no meeting.");
  return String(matched.srih_captureitemid);
}

const FIELD_MODES = "/api/v1/ai/field-modes/capture-item";

/** The hub administrator sets one capture field's mode (F-019's door). */
export async function setFieldMode(system: StartedSystem, column: string, mode: "suggest" | "off", extra: Record<string, unknown> = {}) {
  return callHub(system, "PUT", `${FIELD_MODES}/${column}`, await system.tokenFor(HUB_ADMINISTRATOR), { mode, ...extra });
}

export async function setAiSwitch(system: StartedSystem, enabled: boolean) {
  return callHub(system, "PUT", "/api/v1/ai/switch", await system.tokenFor(HUB_ADMINISTRATOR), { enabled });
}

/**
 * Every capture field in Suggest. Sentiment starts Off once F-020 ships (SM-01), so it is switched on the way a person
 * would in simulation: with a privacy sign-off. Until that is built the mode already reads `suggest` and nothing is sent.
 */
async function everyFieldSuggest(system: StartedSystem): Promise<void> {
  const token = await system.tokenFor(HUB_ADMINISTRATOR);
  const read = await callHub(system, "GET", `${FIELD_MODES}/sentiment`, token);
  if (read.json().mode === "suggest") return;
  const signOff = { signer: "Synthetic Reviewer", date: "2026-12-01", reference: "SYNTHETIC-SIGN-OFF-0001" };
  const changed = await setFieldMode(system, "sentiment", "suggest", { privacySignOff: signOff });
  if (changed.status !== 200) throw new Error(`Sentiment could not be switched on in simulation: ${changed.status} ${changed.text}`);
}

/**
 * Puts the system back to its seed and sets up what a proposal test assumes: AI on, every field Suggest, and calendar
 * matching on for the users whose meetings are asked about. Called before each test, so no test depends on another.
 */
export async function prepareAiCapture(system: StartedSystem, matchingFor: readonly string[] = []): Promise<void> {
  system.records.reset();
  system.assistant.reset();
  system.assistant.setFault("none");
  await everyFieldSuggest(system);
  // Opted in 30 days ago, as the pack's engager01 is: a meeting is offered only when it ended after the opt-in.
  const optedInAt = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  for (const hubUserId of matchingFor) await matchingAs(system, hubUserId).set("on", { now: optedInAt });
}

// --- the doors ---------------------------------------------------------------------------------------

export interface ProposalCallOptions {
  requestId?: string;
  /** The same key on a retry. A new key is used when none is given. */
  key?: string;
  body?: unknown;
}

/** POST /api/v1/capture/items/{id}/proposal as the user whose token this is (no token: no authorization header). */
export function requestProposal(system: StartedSystem, token: string | undefined, itemId: string, options: ProposalCallOptions = {}): Promise<DoorReply> {
  return callBackend(system, token, "POST", proposalPath(itemId), {
    requestId: options.requestId, body: options.body, headers: { "idempotency-key": options.key ?? randomUUID() },
  });
}

/** F-018's review door: opening an item comes first on the screen, and the proposal is asked for after it. */
export const openItem = (system: StartedSystem, token: string, itemId: string): Promise<DoorReply> =>
  callBackend(system, token, "POST", `/api/v1/capture/items/${itemId}/review`);

/** Opens an item as its owner and asks for its proposal; the two calls the review screen makes. */
export async function openAndRequest(system: StartedSystem, hubUserId: string, itemId: string, options: ProposalCallOptions = {}): Promise<DoorReply> {
  const token = await system.tokenFor(hubUserId);
  const opened = await openItem(system, token, itemId);
  if (opened.status !== 200) throw new Error(`The item did not open: ${opened.status} ${opened.text}`);
  return requestProposal(system, token, itemId, options);
}

// --- reading a reply ---------------------------------------------------------------------------------

export interface ShownValue { valueId: string; field: string; valueState: string; aiSuggested: boolean; value: Record<string, unknown> }

export const valuesOf = (reply: DoorReply): ShownValue[] => (reply.body?.values ?? []) as ShownValue[];
export const valuesOfField = (reply: DoorReply, field: string): ShownValue[] => valuesOf(reply).filter((shown) => shown.field === field);

/** Keys in a fixed order, so two JSON texts of one value compare equal. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, inner]) => `${JSON.stringify(key)}:${canonical(inner)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** One shown value in the form the key's `expectedProposal` holds (data-model section 1.1, "Value held in suggestedValue"). */
export function keyFormOf(shown: ShownValue): string {
  const { value } = shown;
  switch (shown.field) {
    case "summary": return `summary|${String(value.text)}`;
    case "sentiment": return `sentiment|${String(value.sentiment)}`;
    case "topics": return `topics|${String(value.topicId)}`;
    case "people": return `people|${String(value.personId)}`;
    case "organisations": return `organisations|${String(value.organisationId)}`;
    case "roles": return `roles|${canonical({ person: value.personId, role: value.roleId })}`;
    default: {
      const owner = value.owner as { personId: string } | null;
      return `deadlines|${canonical({ ...value, owner: owner === null ? null : owner.personId })}`;
    }
  }
}

/** The key's expected rows in the same form, sorted. */
export function keyForms(expected: AiPerUser): string[] {
  const form = (field: string, value: string) => (field === "roles" || field === "deadlines" ? `${field}|${canonical(JSON.parse(value))}` : `${field}|${value}`);
  return expected.expectedProposal.map((row) => form(row.field, row.value)).sort();
}

/** What a reply shows, in the key's form, sorted: the thing to compare with `keyForms`. */
export const shownForms = (reply: DoorReply): string[] => valuesOf(reply).map(keyFormOf).sort();

let viewValidator: ReturnType<Ajv2020["compile"]> | undefined;

/** The reasons a reply body is not a valid `CaptureProposalView`; empty when it is. Undeclared properties are refused. */
export function viewProblems(body: unknown): string[] {
  if (viewValidator === undefined) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    viewValidator = ajv.compile(dereference(AI_BFF_CONTRACT, { $ref: "#/components/schemas/CaptureProposalView" }) as object);
  }
  return viewValidator(body) ? [] : [JSON.stringify(viewValidator.errors?.slice(0, 3))];
}

// --- reading what the hub and the mock hold -----------------------------------------------------------

/** Calls the assistant mock took for a capture request (the event, not the conversation start). */
export const captureCalls = (system: StartedSystem) => mockCalls(system).filter((call) => call.operation === "askInConversation");

/** The request values the assistant mock received, in order (a test-only view; the field log never holds a value). */
export const sentRequests = (system: StartedSystem): Array<Record<string, unknown>> =>
  system.assistant.mock.receivedCaptureRequests(system.assistant.runId) as Array<Record<string, unknown>>;

/** The mock's field log for capture requests: names and classes, never a value (AST-07). */
export const captureFieldLog = (system: StartedSystem) =>
  system.assistant.mock.fieldLog(system.assistant.runId).filter((entry) => entry.outcome.startsWith("askInConversation:"));

/** The AI Suggestion log rows whose target is this capture item. */
export const logRowsOf = (system: StartedSystem, itemId: string) =>
  system.records.readRows("srih_aisuggestions").filter((row) => row.srih_targetrecord === `capture-item:${itemId}`);

/**
 * The log rows of the values a proposal showed, wherever they point now. `logRowsOf` finds only the rows still on the capture item;
 * once the second phase of a confirm has run, an accepted or edited row points at the record it became.
 */
export const logRowsOfProposal = (system: StartedSystem, proposal: DoorReply) => {
  const shown = new Set(valuesOf(proposal).map((value) => value.valueId));
  return system.records.readRows("srih_aisuggestions").filter((row) => shown.has(String(row.srih_aisuggestionid)));
};

export const itemRow =(system: StartedSystem, itemId: string): Record<string, unknown> =>
  system.records.readRow("srih_captureitems", itemId) as Record<string, unknown>;

/** What the item's `aiProposal` column holds, parsed; null when it is empty. */
export function proposalStateOf(system: StartedSystem, itemId: string): Record<string, unknown> | null {
  const text = itemRow(system, itemId).srih_aiproposal;
  return typeof text === "string" && text !== "" ? (JSON.parse(text) as Record<string, unknown>) : null;
}

/** The connector as one seeded user, straight to the records mock: for test set-up only, never for an assertion. */
export function storeAs(system: StartedSystem, hubUserId: string) {
  const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
  const context = {
    identity: { kind: "signed-in" as const, reference: hubUserId },
    userToken: system.recordsMock.run.tokens[hubUserId], requestContext: { requestIdentifier: randomUUID() },
  };
  return { connector, context };
}

/** The AI Suggestion log writer, straight to the records mock: for test set-up only (a row the door would never write). */
export function logWriterOf(system: StartedSystem) {
  const connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
  const context = createAiLogWriterCallContext("ai-suggestion-log-writer", system.recordsMock.run.aiLogWriterToken, { requestIdentifier: randomUUID() });
  return { connector, context };
}

/**
 * Writes the item's `aiProposal` column as its owner, to put an item in a state no single request leaves it in (a request
 * cut short, a confirm half done). Set-up only: the assertions read the item back through the door and the store.
 */
export async function setProposalState(system: StartedSystem, ownerId: string, itemId: string, state: Record<string, unknown> | null): Promise<void> {
  const { connector, context } = storeAs(system, ownerId);
  const version = system.records.readVersion("srih_captureitems", itemId) as string;
  const changed = await connector.updateRecord(context, "capture-item", itemId, version, { aiProposal: state === null ? null : JSON.stringify(state) });
  if (changed.status !== "success") throw new Error(`The item's AI state was not set: ${changed.error.category}`);
}

/**
 * AI query entries of the access log that name this capture item. The access log and the security event only take a table
 * name of letters, digits and underscores, so the item's table is its store name `srih_captureitem`, not `capture-item`
 * (correction of T032's helper, recorded in implementation-notes.md).
 */
const CAPTURE_ITEM_TABLE = "srih_captureitem";
export const queryEntriesOf = (system: StartedSystem, itemId: string) =>
  aiQueryEntries(system).filter((row) => row.srih_recordtable === CAPTURE_ITEM_TABLE && String(row.srih_recordids).split("\n").includes(itemId));

/** `ai.query` security events of this capture item. */
export async function queryEventsOf(system: StartedSystem, itemId: string) {
  return (await aiQueryEvents(system)).filter((event) => event.record.table === CAPTURE_ITEM_TABLE && event.record.id === itemId);
}

/** Every AI query entry the access log holds, for the "none was written" checks. */
export const allQueryEntries = (system: StartedSystem) => aiQueryEntries(system);
