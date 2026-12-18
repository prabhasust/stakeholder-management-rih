// F-035: what the activity door tests share. It names the contract, lists its operations with sample paths, signs in a seeded
// user by role and calls a door on a started system. Test-only: nothing here is loaded by the hub or a mock.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { dereference, followRef, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

export const ACTIVITY_CONTRACT = "specs/035-activity-feed-and-light/contracts/activity-bff.openapi.yaml";
export const ACTIVITY_BASE = "/api/v1/activity";

/**
 * The operations whose door a later task builds. Until then each answers 501, and the generic door inventory
 * (door-inventory.test.ts) lets exactly these through. Each door task removes its operation from this list; the activity
 * inventory fails if a built door is still listed, so the list only shrinks and is empty when F-035's doors are done.
 */
export const ACTIVITY_DOORS_NOT_BUILT: readonly string[] = [];

/** The first seeded user who holds a role (role ids are F-006's; a test names the role it needs). */
export function seededUserWithRole(role: string): string {
  const user = seededUsers().find((candidate) => candidate.roles.includes(role));
  if (!user) throw new Error(`No seeded user holds ${role}.`);
  return user.hubUserId;
}

export const tokenForRole = (system: StartedSystem, role: string): Promise<string> => system.tokenFor(seededUserWithRole(role));

/** One declared operation with its path filled with sample values, and the statuses its contract declares. */
export interface DeclaredOperation { method: string; path: string; name: string; takesBody: boolean; declared: string[] }

/** Sample values for the path parameters: a kind the contract allows, and an item kind. */
const SAMPLE_PATH_VALUES: Record<string, string> = { kind: "people", itemKind: "change" };

export function declaredOperations(): DeclaredOperation[] {
  const document = loadContractFile(ACTIVITY_CONTRACT);
  return operationsOf(document).map(({ method, path, operation }) => {
    const resolved = dereference(ACTIVITY_CONTRACT, operation) as Json;
    return {
      method,
      path: path.replace(/\{([^}]+)\}/g, (_whole, name: string) => SAMPLE_PATH_VALUES[name] ?? randomUUID()),
      name: String(resolved.operationId),
      takesBody: resolved.requestBody !== undefined,
      declared: Object.keys((resolved.responses ?? {}) as Json),
    };
  });
}

/** Calls one declared operation with a fresh Idempotency-Key. A body is sent only where the contract has one. */
export const callDeclared = (system: StartedSystem, token: string, operation: DeclaredOperation, extra: Record<string, string> = {}): Promise<DoorReply> =>
  callBackend(system, token, operation.method, operation.path, {
    ...(operation.takesBody ? { body: {} } : {}),
    headers: { "idempotency-key": randomUUID(), ...extra },
  });

const validators = new Map<string, (value: unknown) => string[]>();

/** The errors of a body against one named schema of the activity contract (cross-file references followed). */
export function activityContractErrors(schemaName: string, body: unknown): string[] {
  let validate = validators.get(schemaName);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const compiled = ajv.compile(dereference(ACTIVITY_CONTRACT, followRef(ACTIVITY_CONTRACT, `#/components/schemas/${schemaName}`).node) as Json);
    validate = (value: unknown) => (compiled(value) ? [] : (compiled.errors ?? []).map((error) => `${error.instancePath} ${error.message}`));
    validators.set(schemaName, validate);
  }
  return validate(body);
}

// ---- the activity answer key (test data only; no hub or mock code loads it, FR-030) ----

/** The path segment of a feed record's kind (`person` is `people`): the activity doors name records by this. */
export const PATH_KIND_OF: Record<string, string> = { person: "people", organisation: "organisations", issue: "issues", commitment: "commitments" };

export interface KeyItem { itemKind: string; id: string; words: string; badge: string; link: string; systemEntry?: boolean }
export interface KeyEntry {
  caseId: string;
  seededUser: string;
  expected: {
    feeds?: Partial<Record<"all" | "followed" | "owned" | "mentioned", KeyItem[]>>;
    pages?: number;
    complete?: boolean;
    recordActivity?: Array<{ record: string; items: KeyItem[]; notFound?: boolean }>;
    following?: string[];
    neverSeen?: { records?: string[]; fieldNames?: string[]; canaries?: string[]; texts?: string[] };
    /** What a user's follow, mention and mark attempts come to (the key's `attempts`). A mention names its colleagues by outcome. */
    attempts?: Array<{
      action: string; target: string; outcome: "done" | "refused"; sent?: string[]; notSent?: string[]; rowsAfter?: number;
      refusal?: { status: number; type: string; field?: string };
    }>;
  };
}

let loadedKey: { entries: KeyEntry[] } | undefined;
export function activityKey(): { entries: KeyEntry[] } {
  loadedKey ??= JSON.parse(readFileSync("data/synthetic/answer-key/activity-answer-key.json", "utf8")) as { entries: KeyEntry[] };
  return loadedKey;
}

/** The first entry per seeded user that carries feeds: one user's feed is the same in every case that names it. */
export function feedEntriesByUser(): Map<string, KeyEntry> {
  const byUser = new Map<string, KeyEntry>();
  for (const entry of activityKey().entries) if (entry.expected.feeds && !byUser.has(entry.seededUser)) byUser.set(entry.seededUser, entry);
  return byUser;
}

/** Every page of one filter of the feed as a seeded user, following `nextCursor`. */
export async function allFeedPages(system: StartedSystem, userId: string, filter: string, pageSize = 100): Promise<DoorReply[]> {
  const token = await system.tokenFor(userId);
  const replies: DoorReply[] = [];
  let cursor: string | undefined;
  for (let guard = 0; guard < 50; guard += 1) {
    const query = new URLSearchParams({ filter, pageSize: String(pageSize), ...(cursor ? { cursor } : {}) });
    const reply = await callBackend(system, token, "GET", `${ACTIVITY_BASE}/feed?${query}`);
    replies.push(reply);
    cursor = reply.body?.nextCursor ?? undefined;
    if (reply.status !== 200 || !cursor) break;
  }
  return replies;
}
