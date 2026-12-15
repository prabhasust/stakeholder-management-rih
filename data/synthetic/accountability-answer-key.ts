// F-026 T008 (FR-019; SYN-PRN-04, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the accountability answer key. For each tester and
// each named filter combination: the rows the list and the board must give, in order. It is worked out from the layout of
// the 22 cases and the rows of the records seed under the key's own reading of F-006's rule (access-answer-key.ts) and of
// data-model.md sections 3 to 7, never from the hub's code (services/bff, packages/commitment-rules). It counts every issue,
// commitment and risk in the seed, not only the new cases (FR-018 item 8). Written before the accountability items.
// Test-only: never loaded by the hub or a mock (tests/security/accountability-answer-key-isolation.test.ts).
import { userSeesRecord } from "./access-answer-key";
import { RING_FENCED_SCOPES } from "./access-settings-seed";
import type { AccountabilityLayout, Tester } from "./accountability-layout";
import { hubRowId } from "./hub-records";
import type { SeededHubUserEntry } from "./seeded-users";

type Column = "open" | "in-progress" | "overdue" | "closed";
type DueState = "overdue" | "due-soon" | "none";
type Group = "overdue" | "due-soon" | null;
type ItemType = "issue" | "commitment" | "risk";
type Status = "all-open" | "open" | "in-progress" | "overdue" | "due-soon" | "closed" | "all";
interface Query { owner?: string; stakeholder?: string; stakeholderKind?: "person" | "organisation"; role?: string; status?: Status; arrange?: "owner" | "column"; column?: Column }
interface Row { itemId: string; scope: string; sensitivity: string; mockSeedForm: Record<string, unknown> }

export interface AccountabilityAnswerKey {
  marker: string;
  pack: {
    packVersion: string; calendarAnchorT: string;
    stakeholders: Record<"S1" | "S2" | "S3" | "organisationOfS1", { itemId: string; recordId: string }>;
    testers: Record<Tester, string>;
  };
  items: Array<{
    caseId: string; itemId: string; type: ItemType; ownerProfile: string; scope: string; sensitivity: string; status: string; dueOffsetDays: number | null;
    links: Array<{ person: string; role: string }>; boardColumnAtT: Column | null; openAtT: boolean; dueStateAtT: DueState; removed: "soft-deleted" | "archived" | null; backend: "SYS-006";
  }>;
  views: Array<{ viewId: string; tester: Tester; door: "listAccountabilityItems" | "getAccountabilityBoard"; query: Query; expected: Record<string, unknown> }>;
  ownerChoices: Record<Exclude<Tester, "admin">, string[]>;
  refusals: Array<{ refusalId: string; tester: Tester; method: string; path: string; expectedStatus: number; expectedDroppedFilters?: number; storeChanged: false }>;
  logged: Record<Exclude<Tester, "admin">, string[]>;
  connectorTests: Array<{ door: string; fault: string; expectedStatus: number; expectedProblem: string | null }>;
}
export interface AccountabilityAnswerKeyInputs {
  packVersion: string;
  layout: AccountabilityLayout;
  users: readonly SeededHubUserEntry[];
  /** Every row of the records seed (SYS-006), as the generator derived it. */
  rows: readonly Row[];
}

const MARKER = "SYNTHETIC TEST DATA - F-026 accountability answer key. Not for loading into the hub or a mock.";
const TODAY = "2026-12-01";
const DAY = 24 * 60 * 60 * 1000;
const PAGE = 25;
const COLUMNS: readonly Column[] = ["open", "in-progress", "overdue", "closed"];
const STATUSES: readonly Status[] = ["all-open", "open", "in-progress", "overdue", "due-soon", "closed", "all"];
const TYPE_ORDER: Record<ItemType, number> = { issue: 0, commitment: 1, risk: 2 };
const UNNAMED = "Hub user";
const SET_OF: Record<string, ItemType> = { srih_issues: "issue", srih_commitments: "commitment", srih_risks: "risk" };
const ID_COLUMN: Record<ItemType, string> = { issue: "srih_issueid", commitment: "srih_commitmentid", risk: "srih_riskid" };
const entitySetOf = (type: ItemType) => `srih_${type}s`;
const collator = new Intl.Collator("en-AU", { sensitivity: "base" });
const dayNumber = (isoDate: string) => Math.round(Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`) / DAY);

interface Item {
  id: string; type: ItemType; title: string; status: string; owner: string | null; offset: number | null; scope: string; sensitivity: string;
  open: boolean; dueState: DueState; column: Column | null;
}

/** Worked out again here from data-model.md sections 3 and 4. */
function itemOf(row: Row, type: ItemType): Item {
  const form = row.mockSeedForm;
  const status = String(form.srih_status);
  const offset = type === "commitment" && form.srih_duedate ? dayNumber(String(form.srih_duedate)) - dayNumber(TODAY) : null;
  const open = type === "commitment" ? status === "open" || status === "in-progress" : status !== "closed";
  const dueState: DueState = type === "commitment" && open && offset !== null ? (offset < 0 ? "overdue" : offset <= 7 ? "due-soon" : "none") : "none";
  let column: Column | null;
  if (type !== "commitment") column = open ? "open" : "closed";
  else if (status === "cancelled") column = null;
  else if (status === "done") column = "closed";
  else column = offset !== null && offset < 0 ? "overdue" : status === "in-progress" ? "in-progress" : "open";
  return {
    id: String(form[ID_COLUMN[type]]), type, title: String(form.srih_title), status, owner: (form._srih_responsibleperson_value as string | undefined) ?? null,
    offset, scope: row.scope, sensitivity: row.sensitivity, open, dueState, column,
  };
}

export function createAccountabilityAnswerKey(inputs: AccountabilityAnswerKeyInputs): AccountabilityAnswerKey {
  const { layout } = inputs;
  const { plan, userIds } = layout;
  const users = new Map(inputs.users.map((user) => [user.hubUserId, user]));
  const testers = plan.testers;
  const sees = (tester: Tester, entitySet: string, scope: string, sensitivity: string) =>
    userSeesRecord(users.get(userIds[tester])!, entitySet, scope, sensitivity as never);
  // The doors take the role step `view` on the business class: a hub administrator is refused (FR-011).
  const mayView = (tester: Tester) => users.get(userIds[tester])!.roles.some((role) => ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"].includes(role));

  // The stored rows the store returns: archived rows are left out by the read, and so is a removed commitment (F-021 FR-011).
  const stored = inputs.rows.filter((row) => row.mockSeedForm.statecode !== 1);
  const allItems = stored.flatMap((row) => {
    const type = SET_OF[String(row.mockSeedForm["@srih.entitySet"])];
    return type && !(type === "commitment" && row.mockSeedForm.srih_removal) ? [itemOf(row, type)] : [];
  });
  const links = stored.filter((row) => row.mockSeedForm["@srih.entitySet"] === "srih_links").map((row) => ({
    artefact: String(row.mockSeedForm._srih_artefact_value), person: String(row.mockSeedForm._srih_person_value), role: String(row.mockSeedForm._srih_role_value),
    scope: row.scope, sensitivity: row.sensitivity,
  }));
  const contacts = stored.filter((row) => row.mockSeedForm["@srih.entitySet"] === "contacts");
  const accounts = stored.filter((row) => row.mockSeedForm["@srih.entitySet"] === "accounts");
  // How a hub user is named: from the internal person who holds that hub user (register-facts.ts), else "Hub user".
  const nameOf = new Map(contacts.filter((row) => row.mockSeedForm.srih_persontype === "internal" && row.mockSeedForm._srih_hubuser_value)
    .map((row) => [String(row.mockSeedForm._srih_hubuser_value), String(row.mockSeedForm.fullname)]));
  const displayName = (ownerId: string) => nameOf.get(ownerId) ?? UNNAMED;

  const stakeholder = (name: string) => {
    if (name === "organisationOfS1") return { kind: "organisation" as const, id: hubRowId("organisation", plan.stakeholders.organisationOfS1.organisationNumber) };
    const key = name as "S1" | "S2" | "S3";
    return { kind: "person" as const, id: hubRowId("person", plan.stakeholders[key].personNumber) };
  };
  const roleId = (name: string) => layout.roleIds[name];

  // ------------------------------------------------------------------------------------------- one tester's reading
  function read(tester: Tester, query: Query) {
    const visible = allItems.filter((item) => sees(tester, entitySetOf(item.type), item.scope, item.sensitivity));
    const visibleLinks = links.filter((link) => sees(tester, "srih_links", link.scope, link.sensitivity));
    const ownerChoices = ownerChoicesOf(visible);
    let dropped = 0;
    let filtered = visible;

    if (query.owner !== undefined) {
      const ownerId = userIds[query.owner];
      if (ownerChoices.includes(ownerId)) filtered = filtered.filter((item) => item.owner === ownerId);
      else dropped += 1;
    }
    if (query.stakeholder !== undefined) {
      const target = stakeholder(query.stakeholder);
      const shown = target.kind === "person"
        ? contacts.find((row) => row.mockSeedForm.contactid === target.id && sees(tester, "contacts", row.scope, row.sensitivity))
        : accounts.find((row) => row.mockSeedForm.accountid === target.id && sees(tester, "accounts", row.scope, row.sensitivity));
      if (!shown) dropped += 1;
      else {
        const people = target.kind === "person" ? new Set([target.id]) : new Set(peopleUnder(target.id, tester));
        const linked = new Set(visibleLinks.filter((link) => people.has(link.person)).map((link) => link.artefact));
        filtered = filtered.filter((item) => linked.has(item.id));
      }
    }
    if (query.role !== undefined) {
      const wanted = roleId(query.role);
      const withRole = new Set(visibleLinks.filter((link) => link.role === wanted).map((link) => link.artefact));
      filtered = filtered.filter((item) => withRole.has(item.id));
    }
    const status = query.status ?? "all-open";
    const columnReplacesStatus = query.arrange === "column" && query.column !== undefined && status === "all-open";
    filtered = filtered.filter((item) => (columnReplacesStatus ? true : meetsStatus(item, status))
      && (query.arrange === "column" && query.column !== undefined ? item.column === query.column : true));
    if (query.arrange === "column") filtered = filtered.filter((item) => item.column !== null);
    return { filtered, dropped, ownerChoices };
  }

  /** The owner groups of the viewer's items, in list order: by name, then id; the no-owner group is not a choice. */
  function ownerChoicesOf(items: readonly Item[]): string[] {
    return [...new Set(items.flatMap((item) => (item.owner ? [item.owner] : [])))]
      .sort((first, second) => collator.compare(displayName(first), displayName(second)) || first.localeCompare(second));
  }
  function meetsStatus(item: Item, status: Status): boolean {
    switch (status) {
      case "all-open": return item.open;
      case "open": case "in-progress": case "overdue": return item.column === status;
      case "due-soon": return item.dueState === "due-soon";
      case "closed": return !item.open;
      default: return true;
    }
  }
  /** F-014's roll-up: the organisation, every organisation under it, and the people held by any of them, read as the viewer. */
  function peopleUnder(organisationId: string, tester: Tester): string[] {
    const units = new Set([organisationId]);
    for (let grew = true; grew;) {
      grew = false;
      for (const row of accounts) {
        const parent = row.mockSeedForm._parentaccountid_value as string | undefined;
        if (parent && units.has(parent) && !units.has(String(row.mockSeedForm.accountid))) { units.add(String(row.mockSeedForm.accountid)); grew = true; }
      }
    }
    return contacts.filter((row) => units.has(String(row.mockSeedForm._parentcustomerid_value)) && sees(tester, "contacts", row.scope, row.sensitivity))
      .map((row) => String(row.mockSeedForm.contactid));
  }

  // ------------------------------------------------------------------------------------------- order (data-model.md section 6)
  const compareTail = (first: Item, second: Item) => collator.compare(first.title, second.title) || TYPE_ORDER[first.type] - TYPE_ORDER[second.type] || first.id.localeCompare(second.id);
  const compareDue = (first: Item, second: Item) => (first.offset !== null && second.offset !== null ? first.offset - second.offset : 0);
  const rank = (item: Item) => (item.dueState === "overdue" ? 0 : item.dueState === "due-soon" ? 1 : item.offset !== null ? 2 : 3);
  const listOrder = (first: Item, second: Item) => rank(first) - rank(second) || compareDue(first, second) || compareTail(first, second);
  const boardOrder = (first: Item, second: Item) => (first.offset !== null) === (second.offset !== null)
    ? compareDue(first, second) || compareTail(first, second) : first.offset !== null ? -1 : 1;
  const pinned = (item: Item): Group => (item.dueState === "none" ? null : item.dueState);

  function listView(tester: Tester, query: Query) {
    const { filtered, dropped } = read(tester, query);
    let rows: Item[];
    let ownerGroupOrder: Array<string | null> = [];
    if (query.arrange === "column") {
      rows = COLUMNS.flatMap((column) => filtered.filter((item) => item.column === column).sort(boardOrder));
    } else {
      const owners = ownerChoicesOf(filtered);
      ownerGroupOrder = [...owners, ...(filtered.some((item) => item.owner === null) ? [null] : [])];
      rows = ownerGroupOrder.flatMap((owner) => filtered.filter((item) => item.owner === owner).sort(listOrder));
    }
    return {
      httpStatus: 200, rows: rows.map((item) => item.id), ownerGroupOrder,
      pinnedGroupOf: Object.fromEntries(rows.map((item) => [item.id, pinned(item)])), total: rows.length, droppedFilters: dropped, complete: true,
    };
  }
  function boardView(tester: Tester, query: Query) {
    const { filtered, dropped } = read(tester, { ...query, arrange: undefined, column: undefined });
    const onBoard = filtered.filter((item) => item.column !== null);
    return {
      httpStatus: 200, droppedFilters: dropped, complete: true,
      columns: COLUMNS.map((column) => {
        const inColumn = onBoard.filter((item) => item.column === column).sort(boardOrder);
        return { column, rows: inColumn.slice(0, PAGE).map((item) => item.id), total: inColumn.length };
      }),
    };
  }

  // ------------------------------------------------------------------------------------------- the views
  const people = ["S1", "S2", "S3"];
  const queries: Array<[string, Query]> = [["DEFAULT", {}]];
  for (const status of STATUSES) queries.push([`STATUS-${status}`.toUpperCase(), { status }]);
  for (const owner of ["engagerOwner", "relOwner", "lead", "steward", "retailOwner"]) queries.push([`OWNER-${owner}`.toUpperCase(), { owner }]);
  for (const name of people) queries.push([`STAKEHOLDER-${name}`, { stakeholder: name, stakeholderKind: "person" }]);
  queries.push(["ORG-S1", { stakeholder: "organisationOfS1", stakeholderKind: "organisation" }]);
  for (const role of ["Regulator", "Policy setter", "Distributor", "Former Liaison"]) queries.push([`ROLE-${role}`.toUpperCase().replace(/ /g, "-"), { role }]);
  queries.push(["OWNER-STAKEHOLDER", { owner: "engagerOwner", stakeholder: "S1", stakeholderKind: "person" }]);
  queries.push(["STAKEHOLDER-ROLE", { stakeholder: "S1", stakeholderKind: "person", role: "Regulator" }]);
  queries.push(["ORG-S1-ALL", { stakeholder: "organisationOfS1", stakeholderKind: "organisation", status: "all" }]);
  for (const column of COLUMNS) {
    queries.push([`COLUMN-${column}`.toUpperCase(), { arrange: "column", column }]);
    queries.push([`COLUMN-${column}-ALL`.toUpperCase(), { arrange: "column", column, status: "all" }]);
  }
  queries.push(["ARRANGE-COLUMN", { arrange: "column" }]);

  const views: AccountabilityAnswerKey["views"] = [];
  for (const tester of testers) {
    for (const [name, query] of queries) {
      const door = "listAccountabilityItems" as const;
      views.push({ viewId: `ACV-VIEW-${tester.toUpperCase()}-${name}`, tester, door, query, expected: mayView(tester) ? listView(tester, query) : { httpStatus: 403 } });
    }
    for (const [name, query] of queries.filter(([, one]) => one.arrange === undefined)) {
      const door = "getAccountabilityBoard" as const;
      views.push({ viewId: `ACV-VIEW-${tester.toUpperCase()}-BOARD-${name}`, tester, door, query, expected: mayView(tester) ? boardView(tester, query) : { httpStatus: 403 } });
    }
  }

  // The cases the viewer must not find, whatever the filter: the hidden and the removed ones (FR-006, FR-010).
  const caseIdOf = new Map(layout.cases.map((one) => [one.id, one.caseId]));
  for (const view of views) {
    if (view.expected.httpStatus !== 200) continue;
    const found = new Set<string>(view.door === "listAccountabilityItems" ? (view.expected.rows as string[]) : (view.expected.columns as Array<{ rows: string[] }>).flatMap((column) => column.rows));
    const visibleCases = new Set(read(view.tester, {}).filtered.map((item) => item.id));
    view.expected.absentCaseIds = layout.cases.filter((one) => !visibleCases.has(one.id) && !found.has(one.id)).map((one) => one.caseId);
  }

  const ownerChoices = Object.fromEntries((["engagerGeneral", "engagerOwner", "retailEngager", "execFull"] as const)
    .map((tester) => [tester, ownerChoicesOf(allItems.filter((item) => sees(tester, entitySetOf(item.type), item.scope, item.sensitivity)))])) as AccountabilityAnswerKey["ownerChoices"];

  // F-006 writes an access-log entry for every row the store returned that is restricted or in a ring-fenced scope,
  // including rows off the page (R-11). The key lists both kinds (coordinator decision, 10 Dec).
  const fencedScopes: readonly string[] = RING_FENCED_SCOPES;
  const isLoggedRead = (one: AccountabilityLayout["cases"][number]): boolean => one.sensitivity === "restricted" || fencedScopes.includes(one.scope);
  const logged = Object.fromEntries((["engagerGeneral", "engagerOwner", "retailEngager", "execFull"] as const).map((tester) => [tester,
    layout.cases.filter((one) => isLoggedRead(one) && one.removal === null && sees(tester, entitySetOf(one.type), one.scope, one.sensitivity)).map((one) => one.caseId)])) as AccountabilityAnswerKey["logged"];

  const paths = ["/api/v1/accountability", "/api/v1/accountability/board", "/api/v1/accountability/owners"];
  const refusals: AccountabilityAnswerKey["refusals"] = [];
  for (const [index, path] of paths.entries()) {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) refusals.push({ refusalId: `ACV-REF-${method}-${index + 1}`, tester: "engagerGeneral", method, path, expectedStatus: 404, storeChanged: false });
  }
  refusals.push({ refusalId: "ACV-REF-ADMIN-GET", tester: "admin", method: "GET", path: paths[0], expectedStatus: 403, storeChanged: false });
  refusals.push({ refusalId: "ACV-REF-HIDDEN-STAKEHOLDER", tester: "retailEngager", method: "GET", path: `${paths[0]}?stakeholder=S1&stakeholderKind=person`, expectedStatus: 200, expectedDroppedFilters: 1, storeChanged: false });
  refusals.push({ refusalId: "ACV-REF-UNKNOWN-STAKEHOLDER", tester: "retailEngager", method: "GET", path: `${paths[0]}?stakeholder=unknown&stakeholderKind=person`, expectedStatus: 200, expectedDroppedFilters: 1, storeChanged: false });

  const faults: Array<[string, number, string | null]> = [["down", 503, "unavailable"], ["slow", 503, "unavailable"], ["throttled", 429, "throttled"], ["bad_data", 503, "unavailable"], ["duplicate", 200, null]];
  const connectorTests = ["listAccountabilityItems", "getAccountabilityBoard", "listAccountabilityOwners"]
    .flatMap((door) => faults.map(([fault, expectedStatus, expectedProblem]) => ({ door, fault, expectedStatus, expectedProblem })));

  const personName = (number: number) => (number === plan.stakeholders.S1.personNumber ? "S1" : number === plan.stakeholders.S2.personNumber ? "S2" : number === plan.stakeholders.S3.personNumber ? "S3" : `internal-${number}`);
  const items = layout.cases.map((one) => {
    const item = { open: one.type === "commitment" ? one.status === "open" || one.status === "in-progress" : one.status !== "closed" };
    const offset = one.dueOffsetDays;
    const dueStateAtT: DueState = one.type === "commitment" && item.open && offset !== null ? (offset < 0 ? "overdue" : offset <= 7 ? "due-soon" : "none") : "none";
    const column: Column | null = one.type !== "commitment" ? (item.open ? "open" : "closed")
      : one.status === "cancelled" ? null : one.status === "done" ? "closed" : offset !== null && offset < 0 ? "overdue" : one.status === "in-progress" ? "in-progress" : "open";
    return {
      caseId: one.caseId, itemId: one.id, type: one.type, ownerProfile: one.ownerProfile, scope: one.scope, sensitivity: one.sensitivity, status: one.status,
      dueOffsetDays: offset, links: one.links.map((link) => ({ person: personName(link.personNumber), role: Object.entries(layout.roleIds).find(([, id]) => id === link.roleId)![0] })),
      boardColumnAtT: column, openAtT: item.open, dueStateAtT, removed: one.removal, backend: "SYS-006" as const,
    };
  });

  const castRef = (itemId: string, recordId: string) => ({ itemId, recordId });
  return {
    marker: MARKER,
    pack: {
      packVersion: inputs.packVersion, calendarAnchorT: TODAY,
      stakeholders: {
        S1: castRef(plan.stakeholders.S1.itemId, hubRowId("person", plan.stakeholders.S1.personNumber)),
        S2: castRef(plan.stakeholders.S2.itemId, hubRowId("person", plan.stakeholders.S2.personNumber)),
        S3: castRef(plan.stakeholders.S3.itemId, hubRowId("person", plan.stakeholders.S3.personNumber)),
        organisationOfS1: castRef(plan.stakeholders.organisationOfS1.itemId, hubRowId("organisation", plan.stakeholders.organisationOfS1.organisationNumber)),
      },
      testers: Object.fromEntries(testers.map((tester) => [tester, userIds[tester]])) as Record<Tester, string>,
    },
    items, views, ownerChoices, refusals, logged, connectorTests,
  };
}
