// F-045 T047 (FR-004, FR-005, FR-015; contracts/policy-watch-bff.openapi.yaml `getWatchItem`): one watch item for the signed-in user.
//   - The item is read as the user through F-006. One the user may not open is exactly a missing one: the same 404 body (FS-ACC-04).
//   - `actions` says what the user may do: all four are true only for a user with the Q4 right (role `se_lead` or `data_steward`) whom
//     F-006 also lets edit this item, and all false for everyone else.
//   - Every text shown is the feed's public text, returned as data: the web app shows it as plain text and nothing here acts on it.
//   - T060: suggestions are worked out for this viewer (suggestion-rule.ts); T062: the links the viewer may open are listed.
// T078: each receipt is read at the portal for this viewer (receipts.ts) and, for a Q4 viewer, a changed or old status is stored.
// `watchItemPage` is the page itself, so a write door can answer with the page as it stands after the change.
import { decideAction } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { problemOfStoreFailure } from "../api/register-problems";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { holdsQ4Role } from "./access";
import { readStoredReceipts, receiptViewsOf } from "./receipts";
import type { PolicyWatchDoorCall, PolicyWatchDoorServices } from "./routes";
import { suggestionReadersOf } from "./suggestion-reads";
import { suggestionsForItems } from "./suggestion-rule";
import { watchItemFieldsOf } from "./watch-item-view";
import { readWatchLinks } from "./watch-links-read";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ITEM_FIELDS = ["kind", "title", "organisationName", "publishedAt", "opensAt", "closesAt", "link", "questions", "paperLink", "paperTitle", "paperPublishedAt", "sensitivity"];

const notFound: RegisterDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };
const unavailable: RegisterDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };

const textOf = (value: unknown): string | undefined => (typeof value === "string" && value.length > 0 ? value : undefined);

/** The questions as a list of texts; anything else is no questions. */
function questionsOf(value: unknown): string[] | undefined {
  const list = Array.isArray(value) ? value : typeof value === "string" ? safeList(value) : undefined;
  const questions = list?.filter((question): question is string => typeof question === "string" && question.length > 0);
  return questions !== undefined && questions.length > 0 ? questions : undefined;
}

function safeList(json: string): unknown[] | undefined {
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

/**
 * How the page shows its receipts: `refresh` reads each one at the portal for this viewer (and stores a changed status for a Q4 viewer); the default is
 * the stored status, with no portal call, for a write door that answers with the page as it stands (`freshReceiptRowIds` marks one read a moment ago).
 */
export type PageReceipts = "refresh" | { freshReceiptRowIds?: ReadonlySet<string> };

/** The page of one item as this reader's user sees it now; 404 when it is missing or hidden. */
export async function watchItemPage(services: PolicyWatchDoorServices, reader: RegisterReader, id: string, receiptsShown: PageReceipts = {}): Promise<RegisterDoorOutcome> {
  const failureOf = (failure: Parameters<typeof problemOfStoreFailure>[0]): RegisterDoorOutcome => ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "one") });
  const read = await reader.readOne("watch-item", id, ITEM_FIELDS);
  if (!read.ok) return failureOf(read.failure);
  if (read.value === undefined) return notFound;
  const row = read.value;
  const shared = watchItemFieldsOf(row, (services.now ?? (() => new Date()))());
  const link = textOf(row.link);
  const sensitivity = textOf(row.sensitivity);
  // A row that is not a whole watch item is answered as missing: nothing half-made is shown.
  if (shared === undefined || link === undefined || sensitivity === undefined) return notFound;

  const user = await reader.user();
  const mayAct = holdsQ4Role(user.roles) && decideAction(user, "edit", factsOf("watch-item", row)).allowed;
  const suggested = await suggestionsForItems([{ id, organisationName: shared.organisationName, scope: textOf(row.scope) ?? "" }], suggestionReadersOf(reader));
  if (!suggested.ok) return failureOf(suggested.failure);
  const links = await readWatchLinks(reader, id);
  if (!links.ok) return failureOf(links.failure);
  const storedReceipts = await readStoredReceipts(reader, [id]);
  if (!storedReceipts.ok) return failureOf(storedReceipts.failure);
  const receipts = await receiptViewsOf({
    services, reader, item: row, stored: storedReceipts.value.get(id) ?? [], showReceiptId: holdsQ4Role(user.roles),
    mode: receiptsShown === "refresh" ? { kind: "item", storeStatus: mayAct } : { kind: "stored", freshReceiptRowIds: receiptsShown.freshReceiptRowIds },
  });
  const questions = questionsOf(row.questions);
  const paperLink = textOf(row.paperLink);
  const paperTitle = textOf(row.paperTitle);
  const paperPublishedAt = textOf(row.paperPublishedAt);
  return {
    kind: "ok",
    body: {
      ...shared,
      link,
      sensitivity,
      ...(questions === undefined ? {} : { questions }),
      ...(paperLink === undefined || paperTitle === undefined ? {} : { paper: { link: paperLink, title: paperTitle, ...(paperPublishedAt === undefined ? {} : { publishedAt: paperPublishedAt }) } }),
      suggestions: suggested.value.get(id) ?? { people: [], issues: [], moreNotShown: false },
      links: links.value,
      receipts,
      actions: { decide: mayAct, link: mayAct, unlink: mayAct, recordReceipt: mayAct },
    },
  };
}

export async function getWatchItemDoor(services: PolicyWatchDoorServices, call: PolicyWatchDoorCall): Promise<RegisterDoorOutcome> {
  const id = call.route.id ?? "";
  if (!UUID.test(id)) return { kind: "problem", problem: { kind: "bad_request", field: "id" } };
  for (const name of new Set(call.query.keys())) return { kind: "problem", problem: { kind: "bad_request", field: name.slice(0, 60) } };
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  // Reading an item writes no access-log entry: its text is public feed text and shown suggestions are not logged (FR-014, data-model
  // section 7). Reads that gather rows write no entry of their own.
  reader.request.gathered = [];
  return watchItemPage(services, reader, id.toLowerCase(), "refresh");
}
