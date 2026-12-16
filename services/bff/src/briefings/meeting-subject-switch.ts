// F-030 (pr feedback 1, ruling 1; open item OI-F030-MEETING-BODY): the one switch for briefing on a meeting.
// A calendar event read can carry the event body, and what the hub may do with a body is a data-handling decision that belongs to the
// owner. Until the owner decides, a briefing for a meeting subject reads no calendar event at all: the list is empty and generate answers
// 404 not_found, as if there were no such meeting. It is a constant, not a setting: no user or administrator can change it.

/** Set to true only by a reviewed change that cites the owner's decision on OI-F030-MEETING-BODY. */
export const BRIEFING_MEETING_SUBJECTS_SWITCHED_ON = false;

/**
 * Whether briefing on a meeting is switched on for this backend. `testSwitch` is the start option `briefingMeetingSubjectsTestSwitch`,
 * which the server accepts only in simulated mode under the test harness.
 */
export function isMeetingSubjectSwitchedOn(testSwitch: boolean | undefined): boolean {
  return BRIEFING_MEETING_SUBJECTS_SWITCHED_ON || testSwitch === true;
}
