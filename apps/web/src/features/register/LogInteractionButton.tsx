// The amber primary action of a person's or organisation's record header, "Log interaction" (design-system.md 12.1;
// F-016 FR-025). It is the one place a record page offers logging. It is shown only when a feature has filled the log
// action and the user may create what it makes; the create door decides again on the server.
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { useRecordsSession } from "../../shared/records/records-context";
import type { TimelineSubject } from "../../shared/timeline/timeline-client";
import { LOG_INTERACTION_ACTION_KEY } from "../../shared/timeline/timeline-place";
import { useAllowedTimelineActions } from "../../shared/timeline/useAllowedTimelineActions";

export function LogInteractionButton({ subject }: { subject: TimelineSubject }) {
  const { client } = useRecordsSession();
  const allowed = useAllowedTimelineActions(subject, client.getMyAccess);
  const log = allowed.find((action) => action.key === LOG_INTERACTION_ACTION_KEY);
  if (log === undefined) return null;
  return <PrimaryButton label="Log interaction" onClick={log.run} />;
}
