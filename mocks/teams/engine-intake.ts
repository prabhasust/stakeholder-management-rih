// The Teams mock's scenario engine intake (teams-mock.md TM-07; F-043 Q2 option A). `SYS-003` / `teams.meeting` holds one
// meeting, with its transcript, for each item of the step, recorded as hosted by the side the step's `host_side` names.
// A refusal names its reason, so nothing is dropped silently:
//   class-above-target  an item above `general` (checked first, so nothing above the ceiling is held);
//   bad-payload         no item, an item with no transcript text, or a step that names no side;
//   unknown-recipient   nobody in the meeting is a seeded hub user.
// No connector route serves a held meeting: the hub reads none of it.
import type { EngineEvent } from "../shared/engine-event";
import type { IntakeReply } from "../shared/engine-intake-registry";
import { seededUserOfPerson } from "../outlook-mail/access-rules";
import { isAboveMeetingCeiling } from "./access-rules";
import type { MeetingHost, TeamsStore } from "./notification-store";

const MEETING_ROLES = new Set(["organiser", "attendee"]);
/** The longest transcript the seed profile allows (`meeting.transcript` maxLength). */
const MAX_TRANSCRIPT_LENGTH = 4000;

function hostOf(event: EngineEvent): MeetingHost | undefined {
  const side = event.details?.host_side;
  return side === "government" || side === "client" ? side : undefined;
}

/** Takes one `teams.meeting` event into the run's store, or refuses it with a reason. */
export function takeInMeeting(event: EngineEvent, store: TeamsStore): IntakeReply {
  if (event.items.some(isAboveMeetingCeiling)) return { outcome: "refused", reason: "class-above-target" };
  const host = hostOf(event);
  const transcripts = event.items.map((item) => item.content.body);
  const hasTranscripts = transcripts.length > 0 && transcripts.every((text) => typeof text === "string" && text.length <= MAX_TRANSCRIPT_LENGTH);
  if (host === undefined || !hasTranscripts) return { outcome: "refused", reason: "bad-payload" };
  const participants = [...new Set(event.people
    .filter((person) => MEETING_ROLES.has(person.role))
    .map(seededUserOfPerson)
    .filter((userId): userId is string => userId !== undefined))];
  if (participants.length === 0) return { outcome: "refused", reason: "unknown-recipient" };
  for (const item of event.items) {
    store.addMeeting({
      itemId: item.itemId, host, transcript: String(item.content.body), sensitivity: item.sensitivity, dataClass: item.dataClass,
      participants, origin: "scenario-engine",
    });
  }
  return { outcome: "accepted" };
}
