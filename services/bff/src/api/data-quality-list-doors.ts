// F-031 T042, T058 (FR-003, FR-007, FR-010, FR-011; contract `listDataQualityItems`): GET /api/v1/data-quality/lists/{list}. One page of one list,
// worked out now over the stewarded records the user may open. The role step is first, before any record is read: anyone who does
// not hold `edit` with condition `any` is refused 403 and told no record, name or count. `no-steward` and `leaver-handover` ignore
// `view` and always show everything the user may open. A page is cut from the whole list in a fixed order, and its cursor is bound to
// the user and the list, so another user's or an edited cursor is refused 400 and a page never repeats or skips a record.
import { issueCursor, readCursor } from "./record-cursor";
import { checkedLens, recordsMatchingLens } from "../role-lens/lens-records";
import type { RoleLensChoice } from "../role-lens/lens-input";
import { canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";
import {
  itemOf, isListId, byDateNameId, BUILT_LISTS, LISTS_THAT_IGNORE_VIEW, matchesOfList, staleCandidates, staleMatches, stewardIdsOf,
  type DataQualityItem, type ListMatch, type View,
} from "../data-quality/data-quality-lists";
import { leaverHandoverMatches } from "../data-quality/leaver-handover";
import { readStaleReadings } from "../data-quality/stale-readings";
import { holdsRecertifyGrant, stewardNames } from "../data-quality/steward-eligibility";
import { readStewardedRecords } from "../data-quality/stewarded-records";
import { badRequest, readerOf, readFailure, roleStepRefusal, unavailable, type DataQualityDoor } from "./data-quality-door-call";
import { clock } from "./register-write-doors";

/** The contract's PageSize: a whole number from 1 to 100. Undefined when none was sent; `"bad"` when it is outside the limits. */
function pageSizeOf(raw: string | null): number | undefined | "bad" {
  if (raw === null) return undefined;
  if (!/^\d{1,3}$/.test(raw)) return "bad";
  const size = Number(raw);
  return size >= 1 && size <= 100 ? size : "bad";
}

export const listDataQualityItemsDoor: DataQualityDoor = async (services, call) => {
  const { list } = call.route;
  if (!isListId(list)) return badRequest("list");
  const queryView = call.query.get("view");
  if (queryView !== null && queryView !== "mine" && queryView !== "all") return badRequest("view");
  const view: View | null = queryView;
  const requestedSize = pageSizeOf(call.query.get("pageSize"));
  if (requestedSize === "bad") return badRequest("pageSize");
  if (services.cursorKey === undefined || services.groupsOfNamedUser === undefined) return unavailable;
  const reader = readerOf(services, call);
  if (reader === undefined) return unavailable;
  const refused = await roleStepRefusal(reader, "listDataQualityItems", "person");
  if (refused) return refused;
  // The lists of later phases answer 501 until their tasks are built; the role step above is already theirs.
  if (!BUILT_LISTS.includes(list)) return { kind: "not_built" };

  // The role lens (F-015, T139): the two role ids as sent, checked against the role list before any record is read. An id of the
  // wrong side or not on the list is 400 naming the parameter, never its value.
  const sentLens: Record<string, string> = {};
  for (const name of ["internalRole", "externalRole"]) {
    const value = call.query.get(name);
    if (value !== null) sentLens[name] = value.toLowerCase();
  }
  let lens: RoleLensChoice | undefined;
  if (Object.keys(sentLens).length > 0) {
    const checked = await checkedLens(reader.request, sentLens);
    if (!checked.ok) return readFailure(reader, checked.failure, "many");
    if (!checked.value.ok) return badRequest(checked.value.field);
    lens = checked.value.lens;
  }

  // The view and the lens asked for are part of what a cursor is bound to, so a cursor of one is refused on another.
  const bound = { user: call.claims.oid, list: `${list}:${view ?? "default"}:${lens?.internalRole ?? "-"}:${lens?.externalRole ?? "-"}` };
  const sent = call.query.get("cursor");
  let offset = 0;
  if (sent !== null) {
    const inside = readCursor(services.cursorKey, sent, bound);
    if (inside === undefined || !/^\d{1,6}$/.test(inside)) return badRequest("cursor");
    offset = Number(inside);
  }
  const pageSize = requestedSize ?? await reader.defaultPageSize();

  const user = await reader.user();
  const stewarded = await readStewardedRecords(reader);
  if (!stewarded.ok) return readFailure(reader, stewarded.failure, "many");
  // A read that stopped at its page limit would count too few records; no partial list is shown (most restrictive).
  if (!stewarded.value.complete) return unavailable;
  // `no-steward` always shows all the user may open; for the others a data steward's default is their own records, anyone else's all (A-07).
  const shownView: View = LISTS_THAT_IGNORE_VIEW.includes(list) ? "all" : view ?? (holdsRecertifyGrant(user) ? "mine" : "all");
  const today = canberraDateOf(clock(services));
  const context = {
    rows: stewarded.value.rows, groupsOf: services.groupsOfNamedUser, settings: reader.request.settings, today, view: shownView, viewer: call.claims.oid,
  };
  let matched: ListMatch[];
  if (list === "stale") {
    // Stale is worked out from the contact this user may open and the setting `stale.days` (FR-007, FR-008). If the setting cannot be
    // read the list says so and holds nothing: no count from a guessed threshold (A-10).
    const departed = stewarded.value.departed;
    const readings = await readStaleReadings(reader, staleCandidates({ ...context, departed }), today);
    if (!readings.ok) return readFailure(reader, readings.failure, "many");
    if (readings.value.settingsState === "unavailable") {
      return { kind: "ok", body: { list, view: shownView, total: 0, items: [], settingsState: "unavailable" } };
    }
    matched = staleMatches({ ...context, departed, stale: readings.value });
  } else if (list === "leaver-handover") {
    const handover = await leaverHandoverMatches(reader, { rows: context.rows, departed: stewarded.value.departed, now: clock(services) });
    if (!handover.ok) return readFailure(reader, handover.failure, "many");
    if (!handover.value.complete) return unavailable;
    matched = handover.value.matches;
  } else {
    matched = matchesOfList(list, context);
  }
  // The lens is for the record types that hold a role on a link: issues and positions (F-015 FR-004). A person or an organisation is
  // not on a link as a record, so a lens leaves them as the list gave them.
  if (lens !== undefined) {
    const holding = await recordsMatchingLens(reader.request, lens);
    if (!holding.ok) return readFailure(reader, holding.failure, "many");
    const ids = holding.value.ids;
    if (ids !== null) matched = matched.filter((match) => (match.entry.type !== "issue" && match.entry.type !== "position") || ids.has(match.entry.row.id.toLowerCase()));
    // A lens that could not read every link would show too few records; no partial list is shown (most restrictive).
    if (!holding.value.complete) return unavailable;
  }
  const names = await stewardNames(reader, stewardIdsOf(matched));
  if (!names.ok) return readFailure(reader, names.failure, "many");
  const items: DataQualityItem[] = matched.map((match) => itemOf(match, user, names.value, today)).sort(byDateNameId);
  const page = items.slice(offset, offset + pageSize);
  const more = offset + pageSize < items.length;
  return {
    kind: "ok",
    body: {
      list, view: shownView, total: items.length, items: page,
      ...(more ? { nextCursor: issueCursor(services.cursorKey, String(offset + pageSize), bound) } : {}),
      settingsState: "readable",
    },
  };
};
