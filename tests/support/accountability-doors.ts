// F-026: what the accountability door tests share. It calls the three doors on a started system as a seeded tester,
// reads the accountability answer key, and turns a view's named query (an owner profile, S1, a role name) into the ids
// the doors take, so every expected value comes from the pack (FR-019). Test-only: nothing here is loaded by the hub or a mock.
import { readFileSync } from "node:fs";
import type { AccountabilityAnswerKey } from "../../data/synthetic/accountability-answer-key";
import { layoutAccountability, type AccountabilityLayout, type Tester } from "../../data/synthetic/accountability-layout";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { loadRecordsSeed } from "./records-fixtures";
import type { StartedSystem } from "../helpers/started-system";

export const ACCOUNTABILITY_BASE = "/api/v1/accountability";
export type AccountabilityDoor = "listAccountabilityItems" | "getAccountabilityBoard" | "listAccountabilityOwners";
export type KeyView = AccountabilityAnswerKey["views"][number];

/** The path of each door, under the base. */
export const DOOR_PATHS: Record<AccountabilityDoor, string> = {
  listAccountabilityItems: ACCOUNTABILITY_BASE,
  getAccountabilityBoard: `${ACCOUNTABILITY_BASE}/board`,
  listAccountabilityOwners: `${ACCOUNTABILITY_BASE}/owners`,
};
export const ACCOUNTABILITY_DOORS = Object.keys(DOOR_PATHS) as AccountabilityDoor[];

let loadedKey: AccountabilityAnswerKey | undefined;
export function accountabilityKey(): AccountabilityAnswerKey {
  loadedKey ??= JSON.parse(readFileSync("data/synthetic/answer-key/accountability-answer-key.json", "utf8")) as AccountabilityAnswerKey;
  return loadedKey;
}

let loadedLayout: AccountabilityLayout | undefined;
/** The pack's accountability plan resolved to ids: the owner of each profile and each role's id. */
export function accountabilityLayout(): AccountabilityLayout {
  const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
  loadedLayout ??= layoutAccountability(users);
  return loadedLayout;
}

/** The hub user id of a tester profile. */
export function testerId(tester: Tester): string {
  return accountabilityKey().pack.testers[tester];
}

/** The testers the key has views for who may open the view (the admin is refused, FR-011). */
export const viewingTesters = (): Tester[] => (Object.keys(accountabilityKey().pack.testers) as Tester[]).filter((tester) => tester !== "admin");

/** A case's record id. */
export function caseItemId(caseId: string): string {
  const item = accountabilityKey().items.find((candidate) => candidate.caseId === caseId);
  if (!item) throw new Error(`The accountability answer key has no case ${caseId}.`);
  return item.itemId;
}

/** The record ids of the 22 cases, by case id. */
export const caseIds = () => new Map(accountabilityKey().items.map((item) => [item.itemId, item.caseId]));

/** The key's views of one door, optionally for one tester; fails when there are none, so no test checks nothing. */
export function viewsOf(door: AccountabilityDoor, tester?: Tester, keep: (view: KeyView) => boolean = () => true): KeyView[] {
  const found = accountabilityKey().views.filter((view) => view.door === door && (tester === undefined || view.tester === tester) && keep(view));
  if (found.length === 0) throw new Error(`The accountability answer key has no ${door} view${tester ? ` for ${tester}` : ""}.`);
  return found;
}

export function viewById(viewId: string): KeyView {
  const view = accountabilityKey().views.find((candidate) => candidate.viewId === viewId);
  if (!view) throw new Error(`The accountability answer key has no view ${viewId}.`);
  return view;
}

/** A view's named values turned into the ids a door takes: owner profile, S1 to S3 or S1's organisation, role name. */
export function queryOf(view: Pick<KeyView, "query">): Record<string, string> {
  const { pack } = accountabilityKey();
  const layout = accountabilityLayout();
  const query: Record<string, string> = {};
  for (const [name, value] of Object.entries(view.query)) {
    if (value === undefined) continue;
    if (name === "owner") query.owner = layout.userIds[value] ?? value;
    else if (name === "stakeholder") query.stakeholder = pack.stakeholders[value as keyof typeof pack.stakeholders]?.recordId ?? value;
    else if (name === "role") query.role = layout.roleIds[value] ?? value;
    else query[name] = String(value);
  }
  return query;
}

const queryText = (parameters: Record<string, string>) => {
  const query = new URLSearchParams(parameters);
  return query.size === 0 ? "" : `?${query.toString()}`;
};

/** One door call as a tester's token. */
export function callDoor(system: StartedSystem, token: string, door: AccountabilityDoor, parameters: Record<string, string> = {}, requestId?: string): Promise<DoorReply> {
  return callBackend(system, token, "GET", `${DOOR_PATHS[door]}${queryText(parameters)}`, { requestId });
}

/** One door call with a raw query string, for the parameter-limit tests (a repeated or unknown parameter). */
export function callDoorRaw(system: StartedSystem, token: string, door: AccountabilityDoor, rawQuery: string): Promise<DoorReply> {
  return callBackend(system, token, "GET", `${DOOR_PATHS[door]}${rawQuery === "" ? "" : `?${rawQuery}`}`);
}

/** Every row of the list for a query, page after page (each page through the cursor the door gave). */
export async function allListRows(system: StartedSystem, token: string, parameters: Record<string, string>): Promise<{ replies: DoorReply[]; rowIds: string[] }> {
  const replies: DoorReply[] = [];
  const rowIds: string[] = [];
  let cursor: string | undefined;
  do {
    const reply = await callDoor(system, token, "listAccountabilityItems", { ...parameters, pageSize: "100", ...(cursor ? { cursor } : {}) });
    replies.push(reply);
    if (reply.status !== 200) break;
    rowIds.push(...(reply.body.rows as Array<{ id: string }>).map((row) => row.id));
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined && replies.length < 40);
  return { replies, rowIds };
}

/** A visible person (network, general) whom no issue, commitment or risk links to: a stakeholder with no items at all. */
export function personWithNoItems(): string {
  const records = loadRecordsSeed().records.map((record) => record.mockSeedForm);
  const itemIds = new Set(records.flatMap((form) => [form.srih_issueid, form.srih_commitmentid, form.srih_riskid]).filter((id) => typeof id === "string"));
  const linked = new Set(records.filter((form) => form["@srih.entitySet"] === "srih_links" && typeof form._srih_artefact_value === "string" && itemIds.has(form._srih_artefact_value)).map((form) => form._srih_person_value));
  const NETWORK = 100000000;
  const GENERAL = 100000000;
  const found = records.find((form) => form["@srih.entitySet"] === "contacts" && form.srih_persontype === "external"
    && form.srih_scope === NETWORK && form.srih_sensitivity === GENERAL && !linked.has(form.contactid));
  if (!found) throw new Error("The records seed holds no visible external person without items.");
  return String(found.contactid);
}
