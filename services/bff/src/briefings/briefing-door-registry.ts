// F-030 (CR-F030-07; the F-021 pattern): which function serves each briefing operation. An operation with no door here answers "not
// built" (501) until its task adds one, so a half-built feature never serves anything by accident.
import { actOnAiLineDoor } from "./ai-line-door";
import type { BriefingDoor, BriefingDoorCall, BriefingDoorOutcome, BriefingDoorServices, BriefingOperation } from "./briefing-doors";
import { exportBriefingDoor } from "./export-door";
import { generateBriefingDoor } from "./generate-door";
import { listBriefingIssuesDoor } from "./issues-door";
import { listBriefingMeetingsDoor } from "./meetings-door";
import { markBriefingReviewedDoor } from "./review-door";

export const BUILT_BRIEFING_DOORS: Partial<Record<BriefingOperation, BriefingDoor>> = {
  generateBriefing: generateBriefingDoor,
  actOnAiLine: actOnAiLineDoor,
  listBriefingIssues: listBriefingIssuesDoor,
  markBriefingReviewed: markBriefingReviewedDoor,
  exportBriefing: exportBriefingDoor,
  listBriefingMeetings: listBriefingMeetingsDoor,
};

export function createBriefingDoorServer(doors: Partial<Record<BriefingOperation, BriefingDoor>>): (services: BriefingDoorServices, call: BriefingDoorCall) => Promise<BriefingDoorOutcome> {
  return (services, call) => {
    const door = doors[call.route.operation] ?? (async (): Promise<BriefingDoorOutcome> => ({ kind: "not_built" }));
    return door(services, call);
  };
}

export const serveBriefingDoor = createBriefingDoorServer(BUILT_BRIEFING_DOORS);
