// Asking the hub's assistant route through the started system, and reading what the hub wrote down about it (F-019
// T019, T020). Expected values come from the answer key (assistant-key.ts); this file only sends and reads.
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { DEFAULT_LOCAL_PROFILE } from "../../scripts/local-system/start-system";
import type { SecurityEvent } from "../../packages/security-domain/src/ports/records";
import type { ColumnValues } from "../../mocks/record-store/store";
import { recordDoorFieldsOf } from "../../services/bff/src/records/record-door-fields";
import { compileOpenApiSchema, type OpenApiDocument } from "./contract-validator";
import { sendRequest, type TestResponse } from "./identity-mock-harness";
import type { StartedSystem } from "./started-system";

export const ASK_PATH = "/api/v1/assistant/questions";
const BFF_CONTRACT = "specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml";
const RECORDS_CONTRACT = "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";

export interface AskOptions {
  /** The hub bearer token; none sends no authorization header. */
  token?: string;
  /** The JSON body; `rawBody` sends text as it is instead. */
  body?: unknown;
  rawBody?: string;
  /** A UUID v4; a new one when not given. */
  requestId?: string;
}

/**
 * A copy of the default local profile whose backend allows `requests` a minute from one client address. Every test
 * user asks from 127.0.0.1, so a pack of a few hundred questions would meet the 120-a-minute limit, which is not what
 * the pack tests (the limit has its own tests). Returns the copy's path; the original is not changed.
 */
export function profileWithBackendRateLimit(requests: number): string {
  const profile = JSON.parse(readFileSync(DEFAULT_LOCAL_PROFILE, "utf8")) as { backend: { rateLimit: { requests: number; unit: string } } };
  profile.backend.rateLimit = { requests, unit: "minute" };
  const path = join(mkdtempSync(join(tmpdir(), "srih-assistant-profile-")), "profile.json");
  writeFileSync(path, JSON.stringify(profile));
  return path;
}

/** POST /api/v1/assistant/questions through the started backend. */
export function askHub(system: StartedSystem, options: AskOptions): Promise<TestResponse> {
  const headers: Record<string, string> = { "content-type": "application/json", "x-request-id": options.requestId ?? randomUUID() };
  if (options.token !== undefined) headers.authorization = `Bearer ${options.token}`;
  const body = options.rawBody ?? JSON.stringify(options.body);
  return sendRequest(system.certificate, `${system.addresses.backend}${ASK_PATH}`, { method: "POST", headers, body });
}

/** Any other backend route as a signed-in user (the AI controls, the record doors): JSON in, the reply as it came. */
export function callHub(system: StartedSystem, method: string, path: string, token: string | undefined, body?: unknown): Promise<TestResponse> {
  const headers: Record<string, string> = { "x-request-id": randomUUID() };
  if (token !== undefined) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  return sendRequest(system.certificate, `${system.addresses.backend}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

/** The reasons a body is not valid against one of the BFF contract's schemas; empty when it is. Undeclared properties are refused. */
export function contractProblems(schemaName: string, body: unknown): string[] {
  const validate = compileOpenApiSchema(parse(readFileSync(BFF_CONTRACT, "utf8")) as OpenApiDocument, schemaName);
  return validate(body) ? [] : [JSON.stringify(validate.errors)];
}

let answerValidator: ReturnType<typeof compileOpenApiSchema> | undefined;

/** The reasons a reply body is not a valid `AssistantAnswer`; empty when it is. Undeclared properties are refused. */
export function answerProblems(body: unknown): string[] {
  answerValidator ??= compileOpenApiSchema(parse(readFileSync(BFF_CONTRACT, "utf8")) as OpenApiDocument, "AssistantAnswer");
  return answerValidator(body) ? [] : [JSON.stringify(answerValidator.errors)];
}

/** Every line written to standard output while it runs: the backend's log lines and the connectors' diagnostics. */
export function captureOutput(): { lines: string[]; stop(): void } {
  const lines: string[] = [];
  const original = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((chunk: string | Uint8Array, ...rest: unknown[]) => {
    lines.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8"));
    return (original as (...args: unknown[]) => boolean)(chunk, ...rest);
  }) as typeof process.stdout.write;
  return { lines, stop: () => { process.stdout.write = original; } };
}

/** The `ai.query` events the hub has put in its security-event outbox. */
export async function aiQueryEvents(system: StartedSystem): Promise<SecurityEvent[]> {
  return (await system.hubSecurityEvents()).filter((event) => event.type === "ai.query");
}

/** The `ai-query` rows of F-006's access log, as the records mock stores them. */
export function aiQueryEntries(system: StartedSystem): ColumnValues[] {
  return system.records.accessLogRows().filter((row) => row.srih_action === "ai-query");
}

/** Calls the assistant mock has logged (a question is two: the new conversation and the activity). */
export function mockCalls(system: StartedSystem) {
  return system.assistant.mock.statusView(system.assistant.runId).requests;
}

/**
 * Every business row of the records mock, as stored, in one text: equal before and after means nothing was changed.
 * The access log is left out: asking writes its AI query entry there.
 */
export function recordsFingerprint(system: StartedSystem): string {
  return JSON.stringify(Object.values(recordsSnapshot(system)));
}

/**
 * Every business row of the records mock, by entity set, as stored (a copy). Two snapshots show which rows a call changed
 * (F-020 T064). The access log is left out, as in the fingerprint.
 */
export function recordsSnapshot(system: StartedSystem): Record<string, ColumnValues[]> {
  const contract = parse(readFileSync(RECORDS_CONTRACT, "utf8")) as { components: { schemas: { Record: { "x-schema-by-entity-set": Record<string, string> } } } };
  const entitySets = Object.keys(contract.components.schemas.Record["x-schema-by-entity-set"]);
  return Object.fromEntries(entitySets.map((entitySet) => [entitySet, structuredClone(system.records.readRows(entitySet))]));
}

/** The record's display name as the hub's own record door gives it to the same user (F-013 getRecord). */
export async function displayNameThroughRecordDoor(system: StartedSystem, token: string, table: string, recordId: string): Promise<string | null> {
  const nameField = recordDoorFieldsOf(table)?.nameField;
  if (nameField === undefined) throw new Error(`The record doors do not offer ${table}.`);
  const reply = await sendRequest(system.certificate, `${system.addresses.backend}/api/v1/records/${table}/${recordId}?fields=${nameField}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (reply.status !== 200) throw new Error(`The record door answered ${reply.status} for ${table}.`);
  return reply.json().displayName as string | null;
}

/** A seeded Network General interaction (U1 may open it): its id and subject. */
export function networkInteraction(): { id: string; subject: string } {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ scope: string; sensitivity: string; mockSeedForm: Record<string, unknown> }> };
  const row = seed.records.find((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions" && record.scope === "network"
    && record.sensitivity === "general" && record.mockSeedForm.srih_status === "confirmed" && record.mockSeedForm.statecode === 0);
  if (!row) throw new Error("The records seed has no confirmed Network General interaction.");
  return { id: String(row.mockSeedForm.srih_interactionid), subject: String(row.mockSeedForm.srih_subject) };
}

/**
 * The statuses of the three record doors (list, read one, search) for a Network General interaction, as the user.
 * AI being off or the assistant being down must never close them (FR-010; T-CTL-01, T-CTL-07).
 */
export async function recordDoorStatuses(system: StartedSystem, token: string): Promise<number[]> {
  const interaction = networkInteraction();
  const doors = await Promise.all([
    callHub(system, "GET", "/api/v1/records/interaction?fields=subject", token),
    callHub(system, "GET", `/api/v1/records/interaction/${interaction.id}?fields=subject`, token),
    callHub(system, "POST", "/api/v1/records/interaction/search", token, { keyword: interaction.subject.slice(0, 20), fields: ["subject"] }),
  ]);
  return doors.map((door) => door.status);
}
