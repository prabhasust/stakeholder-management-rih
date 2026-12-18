// F-022 T026, T027: what the issue door tests share. Doors are called in this process, as a seeded user, over the
// real records mock and the real access services (the same ones the started system uses). A started system could not be
// used: it stops at "seed GEN-034 has no review record", which a person has to write. The doors' routing, replies and
// problem statuses are the backend's own (`issueRouteOf`, `serveIssueDoor`, `statusOf`); only the HTTP wrapper is left out.
// Every expected value comes from the pack's answer key and layout (FR-029), never from the hub's code. Test-only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { layoutMessageLibrary, type LaidIssue, type MessageLibraryLayout } from "../../data/synthetic/message-library-layout";
import type { MessageLibraryAnswerKey, MessageLibraryKeyEntry } from "../../data/synthetic/message-library-answer-key";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import { seedRowsOf } from "./register-store-harness";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { issueRouteOf } from "../../services/bff/src/api/issue-doors";
import { serveIssueDoor } from "../../services/bff/src/api/issue-door-registry";
import type { IssueDoorServices } from "../../services/bff/src/api/issue-door-call";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { statusOf } from "../../services/bff/src/api/problem";
import { createCursorKey } from "../../services/bff/src/api/record-cursor";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { startRegisterStoreHarness, type RegisterStoreHarness } from "./register-store-harness";

export interface IssueSystem {
  harness: RegisterStoreHarness;
  services: IssueDoorServices;
  close(): Promise<void>;
}

/** What a caller of the door sees: the status the backend would send, and the body it would send. */
export interface IssueReply {
  status: number;
  // The shape differs per door and each test checks the part it reads; the contract's shapes are in the contract file.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
}

export async function startIssueSystem(): Promise<IssueSystem> {
  const harness = await startRegisterStoreHarness();
  const access = createSimulatedAccessServices("simulated", harness.running)!;
  const services: IssueDoorServices = {
    access, cursorKey: createCursorKey(), settingsReader: createAccessSettingsReader(), diagnostics: createAccessDiagnostics(() => undefined),
    replies: { kept: createIdempotentReplies(), inFlight: new Map() },
    // The groups F-009's last directory read saw a named hub user in: here the seeded users' own (a named approver or owner, T044).
    groupsOfNamedUser: (hubUserId) => seededUsers().find((user) => user.hubUserId === hubUserId.toLowerCase())?.groupIds,
    knownHubUsers: () => seededUsers().map((user) => user.hubUserId),
  };
  return { harness, services, close: () => harness.close() };
}

/** The seeded user as the pack's generator describes them: what the answer key's own reading of the access rule takes. */
export function hubUserEntry(hubUserId: string): SeededHubUserEntry {
  const found = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers.find((user) => user.hubUserId === hubUserId);
  if (!found) throw new Error(`No seeded hub user ${hubUserId}.`);
  return found;
}

export function userOf(hubUserId: string): SeededUser {
  const found = seededUsers().find((user) => user.hubUserId === hubUserId);
  if (!found) throw new Error(`No seeded user ${hubUserId}.`);
  return found;
}

export interface Sent {
  query?: Record<string, string | undefined>;
  body?: unknown;
  /** The Idempotency-Key; a new one when not given. `null` sends none. */
  key?: string | null;
  version?: string;
  /** The request id the caller passes (X-Request-Id); a new one when not given. T059 reads it back from the store's log entries. */
  requestId?: string;
}

/** One door call as one seeded user. The path is the contract's, for example `/api/v1/issues/{id}`. */
export async function callIssue(system: IssueSystem, hubUserId: string, method: string, path: string, sent: Sent = {}): Promise<IssueReply> {
  const route = issueRouteOf(method, path);
  if (!route) throw new Error(`${method} ${path} is no issue door.`);
  const user = userOf(hubUserId);
  const claims = { oid: user.hubUserId, groups: user.groupIds } as VerifiedClaims;
  const query = new URLSearchParams(Object.entries(sent.query ?? {}).flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])));
  const headers = { idempotencyKey: sent.key === null ? undefined : sent.key ?? randomUUID(), ifMatch: sent.version };
  const outcome = await serveIssueDoor(system.services, { claims, requestId: sent.requestId ?? randomUUID(), route, query, body: sent.body, headers });
  if (outcome.kind === "ok") return { status: outcome.status ?? 200, body: outcome.body };
  if (outcome.kind === "not_built") return { status: 501, body: undefined };
  const { kind, field, reason } = outcome.problem;
  return { status: kind === "conflict" ? 412 : statusOf(kind), body: { type: `urn:srih:problem:${kind}`, ...(field ? { field } : {}), ...(reason ? { reason } : {}) } };
}

export const issueDoors = {
  list: (system: IssueSystem, user: string, query: Record<string, string | undefined> = {}) => callIssue(system, user, "GET", "/api/v1/issues", { query }),
  search: (system: IssueSystem, user: string, keyword: string, cursor?: string) =>
    callIssue(system, user, "POST", "/api/v1/issues/search", { body: { keyword, ...(cursor ? { cursor } : {}) }, key: null }),
  prefill: (system: IssueSystem, user: string, interaction: string) => callIssue(system, user, "GET", "/api/v1/issues/prefill", { query: { interaction } }),
  get: (system: IssueSystem, user: string, id: string) => callIssue(system, user, "GET", `/api/v1/issues/${id}`),
  create: (system: IssueSystem, user: string, body: unknown, key?: string | null) => callIssue(system, user, "POST", "/api/v1/issues", { body, key }),
  update: (system: IssueSystem, user: string, id: string, version: string | undefined, body: unknown, key?: string | null) =>
    callIssue(system, user, "PATCH", `/api/v1/issues/${id}`, { body, version, key }),
  link: (system: IssueSystem, user: string, id: string, body: unknown, key?: string | null) => callIssue(system, user, "POST", `/api/v1/issues/${id}/links`, { body, key }),
};

// ----- the answer key and the layout it was made from -----

let loadedKey: MessageLibraryAnswerKey | undefined;
export const messageKey = (): MessageLibraryAnswerKey => (loadedKey ??= JSON.parse(readFileSync("data/synthetic/answer-key/message-library-answer-key.json", "utf8")) as MessageLibraryAnswerKey);

/** The key's entries of one kind; fails when there are none, so no test checks nothing. */
export function keyEntries(kind: string): MessageLibraryKeyEntry[] {
  const found = messageKey().entries.filter((entry) => entry.kind === kind);
  if (found.length === 0) throw new Error(`The message library answer key has no entry of kind ${kind}.`);
  return found;
}

/** The key's action cases for one operation. */
export function actionEntries(operationId: string): MessageLibraryKeyEntry[] {
  const found = messageKey().entries.filter((entry) => entry.kind === "action" && entry.action?.operationId === operationId);
  if (found.length === 0) throw new Error(`The message library answer key has no action case for ${operationId}.`);
  return found;
}

let loadedLayout: MessageLibraryLayout | undefined;
export function messageLayout(): MessageLibraryLayout {
  loadedLayout ??= layoutMessageLibrary((JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers);
  return loadedLayout;
}

export function laidIssue(caseId: string): LaidIssue {
  const found = messageLayout().issues.find((issue) => issue.caseId === caseId);
  if (!found) throw new Error(`No issue ${caseId} in the pack.`);
  return found;
}

/**
 * Whether the viewer may open the person, by the person's own scope and level in the records seed and the key's reading of F-006's
 * rule. A link is shown only with its person, so the answer key's list of linked people is cut by this.
 * OPEN FINDING (implementation-notes, T026): the plan's `personPlacements` give persons 3011 and 3012 as network/general, but the seed
 * holds them as network/sensitive, so the key lists a link a general-clearance viewer cannot open the person of.
 */
export function mayOpenPerson(hubUserId: string, personId: string): boolean {
  const person = seedRowsOf("contacts").find((row) => row.mockSeedForm.contactid === personId);
  if (!person) throw new Error(`The records seed holds no person ${personId}.`);
  return userSeesRecord(hubUserEntry(hubUserId), "contacts", person.scope, person.sensitivity);
}

/**
 * The people and roles the prefill gives for an interaction, less the pairs whose role is for the other side (FS-DM-04), which
 * linkToIssue and createIssue refuse. OPEN FINDING (implementation-notes, T027): the earlier features' seeded meetings link external
 * people to the placeholder client role, so a prefill passed on as it is would be refused.
 */
export async function linksFromPrefill(system: IssueSystem, user: string, interactionId: string): Promise<Array<{ person: string; role: string }>> {
  const prefill = await issueDoors.prefill(system, user, interactionId);
  if (prefill.status !== 200) throw new Error(`prefill answered ${prefill.status}`);
  const sideOfRole = (roleId: string) => String(seedRowsOf("srih_roles").find((row) => row.mockSeedForm.srih_roleid === roleId)?.mockSeedForm.srih_side);
  const typeOfPerson = (personId: string) => String(seedRowsOf("contacts").find((row) => row.mockSeedForm.contactid === personId)?.mockSeedForm.srih_persontype);
  return (prefill.body.people as Array<{ person: string; role: { id: string } }>)
    .map((entry) => ({ person: entry.person, role: entry.role.id }))
    .filter((link) => sideOfRole(link.role) === (typeOfPerson(link.person) === "internal" ? "client" : "stakeholder"));
}

/** The ids of the plan's own issues. The store holds earlier features' issues too, which the key does not name. */
export const planIssueIds = (): Set<string> => new Set(messageLayout().issues.map((issue) => issue.id));

/** The cards a list or search reply gave, leaving out issues of earlier features. */
export const planCards = (reply: IssueReply): Array<{ id: string; title: string; issueType: string; status: string; owner: { id: string }; sensitivity: string }> =>
  (reply.body.items as Array<{ id: string }>).filter((card) => planIssueIds().has(card.id)) as never;

/** Every page of a list or search, in order. Fails the test when a page is not 200. */
export async function allPages(first: () => Promise<IssueReply>, next: (cursor: string) => Promise<IssueReply>): Promise<IssueReply["body"]["items"]> {
  const items: unknown[] = [];
  let reply = await first();
  for (let page = 0; page < 60; page += 1) {
    if (reply.status !== 200) throw new Error(`page ${page + 1} answered ${reply.status}`);
    items.push(...reply.body.items);
    if (reply.body.nextCursor === undefined) return items;
    reply = await next(reply.body.nextCursor);
  }
  throw new Error("a list did not end in 60 pages");
}
