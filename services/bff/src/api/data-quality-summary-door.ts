// F-031 T066 (FR-010, FR-011, FR-012, FR-014; contract `getDataQualitySummary`): GET /api/v1/data-quality. The counts of the five lists and
// the four measures, worked out now over the stewarded records the user may open. The role step is first, before any record is read, so
// anyone who does not hold `edit` with condition `any` gets 403 and no number. A count is the length of the list the Data quality page
// would show for the same view, so the tab and its list never disagree. A list not built yet counts null. If a setting the page needs
// cannot be read, that number is null and `settingsState` says so; nothing is guessed (A-10).
import { canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";
import { BUILT_LISTS, matchesOfList, staleCandidates, staleMatches, type ListContext, type ListId, type View } from "../data-quality/data-quality-lists";
import { leaverHandoverMatches } from "../data-quality/leaver-handover";
import { measuresOf } from "../data-quality/measures";
import { readStaleReadings } from "../data-quality/stale-readings";
import { holdsRecertifyGrant } from "../data-quality/steward-eligibility";
import { readStewardedRecords } from "../data-quality/stewarded-records";
import { badRequest, readerOf, readFailure, roleStepRefusal, unavailable, type DataQualityDoor } from "./data-quality-door-call";
import { clock } from "./register-write-doors";

export const summaryDoor: DataQualityDoor = async (services, call) => {
  const queryView = call.query.get("view");
  if (queryView !== null && queryView !== "mine" && queryView !== "all") return badRequest("view");
  if (services.groupsOfNamedUser === undefined) return unavailable;
  const reader = readerOf(services, call);
  if (reader === undefined) return unavailable;
  const refused = await roleStepRefusal(reader, "getDataQualitySummary", "person");
  if (refused) return refused;

  const user = await reader.user();
  const stewarded = await readStewardedRecords(reader);
  if (!stewarded.ok) return readFailure(reader, stewarded.failure, "many");
  // A read that stopped at its page limit would count too few records; no partial number is shown (most restrictive).
  if (!stewarded.value.complete) return unavailable;

  // A data steward's default is their own records; anyone else's is everything they may open (A-07).
  const defaultView: View = holdsRecertifyGrant(user) ? "mine" : "all";
  const view: View = queryView ?? defaultView;
  const today = canberraDateOf(clock(services));
  const context: ListContext = {
    rows: stewarded.value.rows, groupsOf: services.groupsOfNamedUser, settings: reader.request.settings, today, view, viewer: call.claims.oid,
  };

  const handover = await leaverHandoverMatches(reader, { rows: context.rows, departed: stewarded.value.departed, now: clock(services) });
  if (!handover.ok) return readFailure(reader, handover.failure, "many");
  const count = (list: Exclude<ListId, "stale" | "leaver-handover">): number | null => (BUILT_LISTS.includes(list) ? matchesOfList(list, { ...context, view: list === "no-steward" ? "all" : view }).length : null);
  const readings = await readStaleReadings(reader, staleCandidates({ ...context, departed: stewarded.value.departed }), today);
  if (!readings.ok) return readFailure(reader, readings.failure, "many");
  const staleCount = readings.value.settingsState === "unavailable" ? null : staleMatches({ ...context, departed: stewarded.value.departed, stale: readings.value }).length;

  // Measures are over every stewarded record the user may open, in either view (data-model section 6).
  const { measures, settingsState: measuresState } = await measuresOf(reader, context);
  return {
    kind: "ok",
    body: {
      view, defaultView,
      counts: {
        "reviews-due": count("reviews-due"), stale: staleCount, unverified: count("unverified"),
        "no-steward": count("no-steward"), "leaver-handover": handover.value.complete ? handover.value.matches.length : null,
      },
      measures,
      settingsState: staleCount === null || measuresState === "unavailable" ? "unavailable" : "readable",
      today,
    },
  };
};
