// What the activity feature puts in the shell (F-035 CR-F035-05 part A, CR-F035-04): the pages at `/feed`, `/feed/following` and
// `/feed/for/<kind>/<id>`, the Follow and Mention a colleague actions on the header of a record's page, and the "Activity" tab of a
// person's, organisation's and commitment's page (the record pages draw registered actions and tabs without importing this feature).
// A commitment is owned, never followed, so it gets no Follow (FR-002), but it can be mentioned and has the tab.
// The navigation item `feed` under My work (CR-F035-05 A and B, DEC-F035-COORD-01) opens these pages. The item owns its sub-paths, so
// `/feed/following` and `/feed/for/<kind>/<id>` come here too, and only for the roles whose navigation row lists `feed`.
// The screens load when first opened, so the first load of the app stays inside F-010's budget; the small controls do not.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerRecordHeaderAction } from "../../shared/records/record-header-actions";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { activityPageOf, recordActivityAddressOf, type ActivityRecordKind } from "./activity-paths";
import type { ActivityView } from "./ActivityScreens";

// The Follow and Mention buttons load when a record page first draws them, not with the app (owner, 16 Dec 2026: "trim
// the first load"). Until then a button is simply not there, as it already is while it asks the backend whether it is
// offered.
const FollowAction = lazy(() => import("./FollowAction").then((module) => ({ default: module.FollowAction })));
const MentionAction = lazy(() => import("./MentionAction").then((module) => ({ default: module.MentionAction })));

const ActivityScreens = lazy(() => import("./ActivityScreens"));

const TITLES = { feed: "Activity feed", following: "Records you follow" } as const;
const RECORD_TITLE = "Activity";

const screen = (page: ActivityView) => (
  <Suspense fallback={<LoadingState />}>
    <ActivityScreens key={typeof page === "object" ? `${page.record.kind}:${page.record.id}` : page} page={page} />
  </Suspense>
);

/** The page of an activity address, or null when the activity screens have none there (the shell's not found). */
export function activityRoutePage(path: string): NonNullable<FeaturePageView> | null {
  const page = activityPageOf(path);
  if (page !== undefined) return { title: TITLES[page], content: screen(page) };
  const record = recordActivityAddressOf(path);
  return record === undefined ? null : { title: RECORD_TITLE, content: screen({ record }) };
}

registerFeaturePage("feed", { ownsSubPaths: true, render: activityRoutePage });

// Registered once, when the app loads. Each action asks the backend whether it is offered, so it shows only where it is.
registerRecordHeaderAction("person", { id: "follow", render: (record) => <Suspense fallback={null}><FollowAction kind="people" id={record.id} /></Suspense> });
registerRecordHeaderAction("organisation", {
  id: "follow",
  render: (record) => <Suspense fallback={null}><FollowAction kind="organisations" id={record.id} /></Suspense>,
});
const MENTION_TABLES: ReadonlyArray<[string, ActivityRecordKind]> = [["person", "people"], ["organisation", "organisations"], ["commitment", "commitments"], ["issue", "issues"]];
for (const [table, kind] of MENTION_TABLES) {
  registerRecordHeaderAction(table, { id: "mention", render: (record) => <Suspense fallback={null}><MentionAction kind={kind} id={record.id} /></Suspense> });
}

// The "Activity" tab of a record's page. The pages place it by `RECORD_TAB_ORDER`, so it takes its place whoever registers first.
// A table's `tabs` are one list that a second registration would replace; this is the only feature that registers through that slot
// (F-016 and F-025 fill the other slots), and a test would show it if that changed.
for (const [table, kind] of MENTION_TABLES) {
  registerRecordPageSlots(table, {
    tabs: [{ id: "activity", label: "Activity", content: (record) => screen({ record: { kind, id: record.id }, inTab: true }) }],
  });
}
