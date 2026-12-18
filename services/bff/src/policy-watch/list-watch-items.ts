// F-045 T047 (FR-003, FR-005, FR-006; contracts/policy-watch-bff.openapi.yaml `listWatchItems`): the watch list for the signed-in user.
//   1 Every input is checked against its limit first and refused with 400 naming the parameter, before the store is asked.
//   2 The items are read as the user through F-006 (`reader.listAll`), so an item the user may not open is not in the read, not counted,
//     and not in the list of organisations. A store that fails gives the door's usual problem and nothing is shown.
//   3 Filters, sort and paging are done here on what was read (the Open or Closed status depends on the hub clock, which the store cannot
//     filter on). A cursor is signed and bound to the query, so one made for another query is refused.
// This door never writes. It reads receipts at the portal (CON-16) for the signed-in user, at most 10 calls a request (T078, DEC-F045-07).
// It also tells when the sources were last read and whether the latest read failed (US4-1, UI-F045-10), from the stored read position.
// ASSUMPTION: a read stops at 1,000 items (10 pages of 100), as every F-013 read does; the list says so by `moreNotShown` only when a
// later task needs it. The pack holds fewer than 100.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { problemOfStoreFailure } from "../api/register-problems";
import { issueCursor, readCursor } from "../api/record-cursor";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { holdsQ4Role } from "./access";
import { MOST_PORTAL_CALLS_PER_LIST, portalCallCap } from "./receipt-reader";
import { readStoredReceipts, receiptViewsOf } from "./receipts";
import type { PolicyWatchDoorCall, PolicyWatchDoorServices } from "./routes";
import { suggestionReadersOf } from "./suggestion-reads";
import { suggestionsForItems, type SuggestionItem } from "./suggestion-rule";
import { LIST_ROW_FIELDS, watchItemFieldsOf, type WatchItemFieldsView } from "./watch-item-view";

const PARAMETERS = ["kind", "organisation", "consultationStatus", "sort", "cursor", "pageSize"];
const SORTS = ["published-newest", "closing-soonest", "closing-latest"] as const;
type Sort = (typeof SORTS)[number];
const DEFAULT_PAGE_SIZE = 25;
const MOST_PER_PAGE = 50;
const MOST_ORGANISATIONS = 100;
const CURSOR = /^[A-Za-z0-9_-]{1,2048}$/;
/** The read of every item the user may open: 10 pages of 100. */
const READ_PAGES = 10;

/** The read position's columns the list needs; the failure category is kept out of what a user sees. */
const HEALTH_FIELDS = ["lastSuccessAt", "lastOutcome"] as const;

const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
const unavailable: RegisterDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };

function problemOf(reader: RegisterReader, failure: ConnectorFailureResult): RegisterDoorOutcome {
  return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "many") };
}

/** The named query parameters only, each at most once; the first one outside the list, or repeated, names itself. */
function checkedQuery(query: URLSearchParams): { values: Record<string, string>; refusal?: RegisterDoorOutcome } {
  const values: Record<string, string> = {};
  for (const name of new Set(query.keys())) {
    if (!PARAMETERS.includes(name)) return { values, refusal: refused(name.slice(0, 60)) };
    const all = query.getAll(name);
    if (all.length > 1) return { values, refusal: refused(name) };
    values[name] = all[0];
  }
  return { values };
}

function pageSizeOf(text: string | undefined): number | "refused" {
  if (text === undefined) return DEFAULT_PAGE_SIZE;
  if (!/^\d{1,2}$/.test(text)) return "refused";
  const size = Number(text);
  return size >= 1 && size <= MOST_PER_PAGE ? size : "refused";
}

/** The sort key of an item; a policy item has no closing time, so it comes after every consultation in a closing sort. */
function closingTime(item: WatchItemFieldsView): number | undefined {
  return item.closesAt === undefined ? undefined : Date.parse(item.closesAt);
}

function sorted(items: WatchItemFieldsView[], sort: Sort): WatchItemFieldsView[] {
  const byNewest = (a: WatchItemFieldsView, b: WatchItemFieldsView) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || a.id.localeCompare(b.id);
  if (sort === "published-newest") return [...items].sort(byNewest);
  const direction = sort === "closing-soonest" ? 1 : -1;
  return [...items].sort((a, b) => {
    const left = closingTime(a);
    const right = closingTime(b);
    if (left === undefined && right === undefined) return byNewest(a, b);
    if (left === undefined) return 1;
    if (right === undefined) return -1;
    return direction * (left - right) || byNewest(a, b);
  });
}

/**
 * When the public sources were last read, and whether the latest read failed. No position yet, or one the user may not read, shows as
 * not failed with no time; the list never fails because of its health line.
 */
async function readHealth(reader: RegisterReader): Promise<{ lastSuccessAt?: string; latestReadFailed: boolean }> {
  const positions = await reader.listAll("watch-read-position", { fields: [...HEALTH_FIELDS] }, 1);
  if (!positions.ok) return { latestReadFailed: false };
  const rows = positions.value.rows;
  const times = rows.flatMap((row) => (typeof row.lastSuccessAt === "string" ? [row.lastSuccessAt] : []));
  const lastSuccessAt = times.sort().at(-1);
  return { ...(lastSuccessAt === undefined ? {} : { lastSuccessAt }), latestReadFailed: rows.some((row) => row.lastOutcome === "failed") };
}

export async function listWatchItemsDoor(services: PolicyWatchDoorServices, call: PolicyWatchDoorCall): Promise<RegisterDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query);
  if (refusal) return refusal;
  const { kind, organisation, consultationStatus, cursor } = values;
  if (kind !== undefined && kind !== "policy_item" && kind !== "consultation") return refused("kind");
  if (consultationStatus !== undefined && consultationStatus !== "open" && consultationStatus !== "closed") return refused("consultationStatus");
  if (organisation !== undefined && (organisation.length < 1 || organisation.length > 200)) return refused("organisation");
  const sort = values.sort === undefined ? "published-newest" : (SORTS as readonly string[]).includes(values.sort) ? (values.sort as Sort) : undefined;
  if (sort === undefined) return refused("sort");
  const pageSize = pageSizeOf(values.pageSize);
  if (pageSize === "refused") return refused("pageSize");
  if (cursor !== undefined && !CURSOR.test(cursor)) return refused("cursor");
  const cursorKey = services.cursorKey;
  if (!cursorKey) return unavailable;
  const bound = { door: "watch-list", kind, organisation, consultationStatus, sort, pageSize };
  const start = cursor === undefined ? 0 : Number(readCursor(cursorKey, cursor, bound));
  if (!Number.isInteger(start) || start < 0) return refused("cursor");

  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  // Reading the list writes no access-log entry: the items are public feed text and shown suggestions are not logged (FR-014, data-model section 7).
  // Reads that gather rows write no entry of their own, so none is written for the people and issues read to work out the suggestions.
  reader.request.gathered = [];
  return (async (): Promise<RegisterDoorOutcome> => {
  const read = await reader.listAll("watch-item", { fields: [...LIST_ROW_FIELDS] }, READ_PAGES);
  if (!read.ok) return problemOf(reader, read.failure);

  const now = (services.now ?? (() => new Date()))();
  const everything = read.value.rows.flatMap((row) => watchItemFieldsOf(row, now) ?? []);
  const scopeOf = new Map(read.value.rows.map((row) => [row.id, typeof row.scope === "string" ? row.scope : ""]));
  // The filter values come only from items this user may open, so a name here is one they could already see.
  const organisations = [...new Set(everything.map((item) => item.organisationName))].sort().slice(0, MOST_ORGANISATIONS);
  const matching = everything.filter((item) =>
    (kind === undefined || item.kind === kind)
    && (organisation === undefined || item.organisationName === organisation)
    && (consultationStatus === undefined || item.consultationStatus === consultationStatus));
  const ordered = sorted(matching, sort);
  const page = ordered.slice(start, start + pageSize);
  const next = start + pageSize < ordered.length ? issueCursor(cursorKey, String(start + pageSize), bound) : undefined;
  // Suggestions are worked out for the rows of this page only, in one set of reads (never one set per row).
  const suggestible: SuggestionItem[] = page.map((item) => ({ id: item.id, organisationName: item.organisationName, scope: scopeOf.get(item.id) ?? "" }));
  const suggested = await suggestionsForItems(suggestible, suggestionReadersOf(reader));
  if (!suggested.ok) return problemOf(reader, suggested.failure);
  const countOf = (id: string): number => {
    const found = suggested.value.get(id);
    return found === undefined ? 0 : found.people.length + found.issues.length;
  };
  // Receipts: stored ones in one request for the page, then read at the portal in row order within the cap of 10 calls; the list never stores (DEC-F045-22).
  const storedReceipts = await readStoredReceipts(reader, page.map((item) => item.id));
  if (!storedReceipts.ok) return problemOf(reader, storedReceipts.failure);
  const rowOf = new Map(read.value.rows.map((row) => [row.id, row]));
  const showReceiptId = holdsQ4Role((await reader.user()).roles);
  const cap = portalCallCap(MOST_PORTAL_CALLS_PER_LIST);
  const rows = [];
  for (const item of page) {
    const receipts = await receiptViewsOf({
      services, reader, item: rowOf.get(item.id)!, stored: storedReceipts.value.get(item.id) ?? [], showReceiptId, mode: { kind: "list", cap },
    });
    rows.push({ ...item, suggestionCount: countOf(item.id), ...(receipts.length === 0 ? {} : { receipts }) });
  }
  return {
    kind: "ok",
    body: {
      items: rows,
      ...(next === undefined ? {} : { nextCursor: next }),
      sourceHealth: await readHealth(reader),
      organisations,
    },
  };
  })();
}
