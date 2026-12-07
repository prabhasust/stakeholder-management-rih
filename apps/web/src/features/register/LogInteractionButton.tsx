// The amber primary action of a person's record header, "Log interaction" (design-system.md 12.1; F-016 FR-025). It is
// shown only when a feature has filled the timeline's log action and the user may create what it makes: the same rule as
// the timeline's own button. The create door decides again on the server.
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { useRecordsSession } from "../../shared/records/records-context";
import { LOG_ONE_ACTION_KEY } from "../../shared/timeline/timeline-place";
import { useAllowedTimelineActions } from "../../shared/timeline/useAllowedTimelineActions";

export function LogInteractionButton({ personId }: { personId: string }) {
  const { client } = useRecordsSession();
  const allowed = useAllowedTimelineActions({ recordType: "person", recordId: personId }, client.getMyAccess);
  const logOne = allowed.find((action) => action.key === LOG_ONE_ACTION_KEY);
  if (logOne === undefined) return null;
  return <PrimaryButton label="Log interaction" onClick={logOne.run} />;
}
