// The timeline actions the signed-in user may take for one subject (F-016 FR-025). The timeline block and the record
// header's "Log interaction" both read it, so the two can never disagree about who is offered the action.
import { useEffect, useState } from "react";
import { allowedQuickCreates } from "../records/quick-create-registry";
import type { MyAccessActions } from "../records/records-client";
import type { TimelineSubject } from "./timeline-client";
import { useTimelineQuickActions, type TimelineQuickAction } from "./timeline-place";

export interface AllowedTimelineAction {
  key: string;
  label: string;
  run: () => void;
}

/** @param getMyAccess the user's actions; without it nothing is offered */
export function useAllowedTimelineActions(subject: TimelineSubject, getMyAccess?: () => Promise<MyAccessActions>): AllowedTimelineAction[] {
  const registered = useTimelineQuickActions();
  const { recordType, recordId } = subject;
  const [allowed, setAllowed] = useState<AllowedTimelineAction[]>([]);

  useEffect(() => {
    if (registered.length === 0 || getMyAccess === undefined) {
      setAllowed([]);
      return;
    }
    let current = true;
    getMyAccess().then(
      (access) => {
        // Each action is given this timeline's subject when it runs, so a person's new interaction starts with them on it.
        const forThisSubject = (action: TimelineQuickAction) => ({ key: action.key, label: action.label, run: () => action.run({ recordType, recordId }) });
        if (current) setAllowed(allowedQuickCreates(registered, access.actions).map(forThisSubject));
      },
      // The list only guides the user; with no answer nothing is offered.
      () => { if (current) setAllowed([]); },
    );
    return () => { current = false; };
  }, [registered, getMyAccess, recordType, recordId]);

  return allowed;
}
