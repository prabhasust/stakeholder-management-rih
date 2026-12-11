// The activity screens, loaded when one is first opened (F-035), so the first load of the app stays inside F-010's budget.
import { FeedPage } from "./FeedPage";
import { FollowingPage } from "./FollowingPage";
import { RecordActivityPage, RecordActivityTab } from "./RecordActivityPage";
import type { ActivityPage, ActivityRecordKind } from "./activity-paths";

/** One record's activity: the page at `/feed/for/<kind>/<id>`, or the content of a record page's "Activity" tab. */
export type ActivityView = ActivityPage | { record: { kind: ActivityRecordKind; id: string }; inTab?: boolean };

export default function ActivityScreens({ page }: { page: ActivityView }) {
  if (typeof page === "object") {
    const { kind, id } = page.record;
    return page.inTab ? <RecordActivityTab kind={kind} id={id} /> : <RecordActivityPage kind={kind} id={id} />;
  }
  switch (page) {
    case "feed": return <FeedPage />;
    case "following": return <FollowingPage />;
  }
}
