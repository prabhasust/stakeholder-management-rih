// F-032 T036 and T037 (FR-033 to FR-037, data-model section 8): the Teams seed (SYS-003, content types 5, 6 and 28).
//
// Why this is not a new pack item kind: a new `kind` would change F-048's pack contract. So the notifications are built here,
// by script, from records the pack already holds (a commitment, a position, a risk, a person, a capture item), and the seed
// of SYS-003 is made from them (derive-seeds.ts), the way the messaging and reports seeds are. The one pack item the seed
// takes as it is, is the CON-04 access plant, which test-plants.ts places.
//
// Every item is at or below `general`. A notification says only its kind in words (words.ts), so it holds no record fact.
import { kindWordsOf } from "../../packages/notification-rules/words";
import type { NotificationKind } from "../../packages/notification-rules/kinds";
import type { MockSeedItem } from "./seed-access";
import { addSimulatedMarking } from "./simulated-markings";
import type { SeededUser } from "./seeded-users";
import type { PackItem } from "./types";

export const TEAMS_TARGET = "SYS-003";
export const DUPLICATE_FIXTURE_ID = "FAULT-SYS-003-DUPLICATE";
export const MALFORMED_FIXTURE_ID = "FAULT-SYS-003-MALFORMED";
/** The one fixed link every message carries: the recipient's own in-hub notification list (FR-011). A simulation domain. */
export const TEAMS_LIST_LINK = "https://evo-sim.example/srih/notifications";
/** Not valid JSON, so it can never pass as a notification body. */
const MALFORMED_BODY = "{\"unfinished\": [1, 2";
const MINUTES_PER_DAY = 24 * 60;

/** FS-NOT-06 is not one of the six kinds and the hub never sends it (FR-006); the seed item for it is the only one with this value. */
type SeededKind = NotificationKind | "capture-waiting";

interface PlannedNotification {
  itemId: string;
  notificationKind: SeededKind;
  /** The kind of pack record it matches, and which of that kind's eligible records (0 is the first). */
  matchesPackKind: PackItem["kind"];
  nth: number;
  /** When it was sent, in minutes from T. At or before T: a notification already in Teams. */
  dateOffset: number;
}

/**
 * One row for each line of Story 8 scenario 8. The four reminder steps match four different commitments; the three position
 * kinds match three different positions. The sent times are fixed, so a rebuild gives the same file.
 */
const PLAN: readonly PlannedNotification[] = [
  { itemId: "TEAMS-NOT-REMINDER-7D", notificationKind: "commitment-reminder", matchesPackKind: "hub-commitment", nth: 0, dateOffset: -7 * MINUTES_PER_DAY },
  { itemId: "TEAMS-NOT-REMINDER-1D", notificationKind: "commitment-reminder", matchesPackKind: "hub-commitment", nth: 1, dateOffset: -3 * MINUTES_PER_DAY },
  { itemId: "TEAMS-NOT-REMINDER-DUE", notificationKind: "commitment-reminder", matchesPackKind: "hub-commitment", nth: 2, dateOffset: -2 * MINUTES_PER_DAY },
  { itemId: "TEAMS-NOT-REMINDER-OVERDUE", notificationKind: "commitment-reminder", matchesPackKind: "hub-commitment", nth: 3, dateOffset: -MINUTES_PER_DAY },
  { itemId: "TEAMS-NOT-SUBMITTED", notificationKind: "position-submitted", matchesPackKind: "position", nth: 0, dateOffset: -6 * MINUTES_PER_DAY },
  { itemId: "TEAMS-NOT-APPROVED", notificationKind: "position-approved", matchesPackKind: "position", nth: 1, dateOffset: -5 * MINUTES_PER_DAY },
  { itemId: "TEAMS-NOT-RETURNED", notificationKind: "position-returned", matchesPackKind: "position", nth: 2, dateOffset: -4 * MINUTES_PER_DAY },
  { itemId: "TEAMS-NOT-RISK", notificationKind: "risk-escalated", matchesPackKind: "risk", nth: 0, dateOffset: -MINUTES_PER_DAY / 2 },
  { itemId: "TEAMS-NOT-OWNER", notificationKind: "owner-changed", matchesPackKind: "person", nth: 0, dateOffset: -MINUTES_PER_DAY / 4 },
  { itemId: "TEAMS-NOT-CAPTURE", notificationKind: "capture-waiting", matchesPackKind: "capture-item", nth: 0, dateOffset: -60 },
];

/** The records a notification may match: General, in the Network scope, and naming the seeded hub user who is told. */
function eligibleRecords(items: readonly PackItem[], kind: PackItem["kind"]): PackItem[] {
  return items.filter((item) => item.kind === kind && item.scope === "network" && item.sensitivity === "general" && item.responsiblePersonId !== undefined);
}

/** The words of a notification: the kind in words and nothing else. FS-NOT-06 uses the reminder words (the profile has no others). */
function wordsOf(kind: SeededKind): string {
  return kindWordsOf(kind === "capture-waiting" ? "commitment-reminder" : kind);
}

/** The Graph ActivityNotification body of contracts/teams-activity-graph.openapi.yaml. */
function activityNotification(kind: SeededKind): Record<string, unknown> {
  const words = wordsOf(kind);
  return {
    topic: { source: "text", value: "SRIH notifications", webUrl: TEAMS_LIST_LINK },
    activityType: "srihNotification",
    previewText: { content: words },
    templateParameters: [{ name: "kind", value: words }],
  };
}

/** The shared fields of every record of this seed. Only the recipient may see it (TM-02). */
function recordOf(fields: { itemId: string; recipient: string; dateOffset: number; realInterfaceForm: Record<string, unknown>; mockSeedForm: Record<string, unknown> }): MockSeedItem {
  return {
    itemId: fields.itemId,
    scope: "network",
    sensitivity: "general",
    responsiblePersonId: fields.recipient,
    permittedViewers: [fields.recipient],
    dateOffset: fields.dateOffset,
    realInterfaceForm: fields.realInterfaceForm,
    mockSeedForm: fields.mockSeedForm,
    rebasingRuleId: "rebasing-t",
    simulatedMarking: true,
    dataClass: "general",
  };
}

/** The notifications the pack's commitments, positions, risk, person and capture item give (FR-034). Throws when the pack has too few. */
export function deriveTeamsNotifications(packItems: readonly PackItem[]): MockSeedItem[] {
  return PLAN.map((planned) => {
    const matched = eligibleRecords(packItems, planned.matchesPackKind)[planned.nth];
    if (matched === undefined) throw new Error(`pack-check-failed teams-seed-no-record ${planned.itemId}`);
    const recipient = matched.responsiblePersonId as string;
    return recordOf({
      itemId: planned.itemId,
      recipient,
      dateOffset: planned.dateOffset,
      realInterfaceForm: activityNotification(planned.notificationKind),
      mockSeedForm: { itemKind: "activity-notification", contentType: 28, recipient, notificationKind: planned.notificationKind, matchesPackRecord: matched.itemId },
    });
  });
}

/** The CON-04 plants the pack holds, as seed records (FR-034, FR-035). The pack item is the source, so its forms are kept as they are. */
export function deriveTeamsPlants(plantItems: readonly PackItem[]): MockSeedItem[] {
  return plantItems.map((item) => ({
    ...recordOf({
      itemId: item.itemId,
      recipient: item.responsiblePersonId as string,
      dateOffset: item.dateOffsetDays * MINUTES_PER_DAY,
      realInterfaceForm: item.realInterfaceForm,
      mockSeedForm: { itemKind: "plant", contentType: 28, recipient: item.responsiblePersonId as string },
    }),
    scope: item.scope,
    sensitivity: item.sensitivity,
    permittedViewers: [...item.permittedViewers],
  }));
}

/**
 * The two fault fixtures, both General. The duplicate is a second copy of the first notification, never of a plant, so no plant
 * value is copied (SYN §9.6). The malformed one holds a body that cannot be read.
 */
export function createTeamsFaultFixtures(notifications: readonly MockSeedItem[]): MockSeedItem[] {
  const first = notifications[0];
  if (first === undefined) throw new Error("pack-check-failed teams-seed-empty");
  const duplicate = recordOf({
    itemId: DUPLICATE_FIXTURE_ID,
    recipient: first.responsiblePersonId,
    dateOffset: first.dateOffset as number,
    realInterfaceForm: structuredClone(first.realInterfaceForm),
    mockSeedForm: { ...structuredClone(first.mockSeedForm), itemKind: "fault-fixture", fault: "duplicate", faultFixtureId: DUPLICATE_FIXTURE_ID },
  });
  const malformed = recordOf({
    itemId: MALFORMED_FIXTURE_ID,
    recipient: first.responsiblePersonId,
    dateOffset: 0,
    realInterfaceForm: { rawBody: MALFORMED_BODY },
    mockSeedForm: { itemKind: "fault-fixture", contentType: 28, recipient: null, fault: "malformed", faultFixtureId: MALFORMED_FIXTURE_ID },
  });
  return [duplicate, malformed];
}

/** The records of the SYS-003 seed: the notifications, the CON-04 plants routed here, and the two fixtures. */
export function deriveTeamsSeedRecords(allItems: readonly PackItem[]): MockSeedItem[] {
  const notifications = deriveTeamsNotifications(allItems);
  // Only F-032's own plant is seeded: the earlier PLANT-ACCESS-007 is a mock-persona item the Teams seed profile refuses (FR-035).
  const plants = deriveTeamsPlants(allItems.filter((item) => item.seedTargets.includes(TEAMS_TARGET) && item.plant?.plantId.startsWith("ACCESS-F032")));
  return [...notifications, ...plants, ...createTeamsFaultFixtures(notifications)];
}

/**
 * What the seed leaves out on purpose (P-09): meetings and transcripts (content types 5 and 6) above `general`. The pack holds
 * no transcript item and its meetings are routed to the calendar seed, so none is seeded today and none is above general here;
 * the count is written to the generation log so the mock's description can state it.
 */
export function countMeetingItemsAboveGeneral(allItems: readonly PackItem[]): { seeded: number; aboveGeneralNotSeeded: number } {
  const meetingLike = allItems.filter((item) => item.seedTargets.includes(TEAMS_TARGET) && (item.kind === "meeting" || item.kind === "transcript"));
  return { seeded: meetingLike.filter((item) => item.sensitivity === "general").length, aboveGeneralNotSeeded: meetingLike.filter((item) => item.sensitivity !== "general").length };
}

/**
 * The CON-04 access plant (replaces the mock-persona plant, FR-035): General, at the Network scope, naming one seeded hub user who
 * may see it and another who may not. The users are the first two engagers who hold the Network scope, lowest id first, so a
 * rebuild picks the same two.
 */
export function teamsAccessPlant(plantId: string, users: readonly SeededUser[], seedTarget: string): { item: PackItem; visibleTo: string; hiddenFrom: string } {
  const engagers = [...users]
    .filter((user) => user.personaKey === "engager" && user.scopes.includes("network"))
    .sort((left, right) => left.hubUserId.localeCompare(right.hubUserId));
  if (engagers.length < 2) throw new Error("pack-check-failed teams-plant-users-missing");
  const [visibleTo, hiddenFrom] = [engagers[0].hubUserId, engagers[1].hubUserId];
  const form = addSimulatedMarking("document", {
    title: `Access test record ${plantId}`,
    body: "Only the seeded recipient may see this notification record.",
    contentType: "chat message",
  });
  const item: PackItem = {
    itemId: `PLANT-${plantId}`,
    kind: "document",
    scope: "network",
    sensitivity: "general",
    dataClass: "general",
    dateOffsetDays: -10,
    responsiblePersonId: visibleTo,
    permittedViewers: [visibleTo],
    simulatedMarking: true,
    rebasingRuleId: "rebasing-t",
    sentiment: null,
    seedTargets: [seedTarget],
    plant: { plantKind: "access", plantId, hiddenFromUserId: hiddenFrom },
    realInterfaceForm: form,
    mockSeedForm: { ...form },
  };
  return { item, visibleTo, hiddenFrom };
}
