// The one switch for calendar matching (FR-006, FR-007; data-model §3.1; DEC-F018-27, interim C). It is a constant, not
// a setting: no user or administrator can change it. Until the security lead records yes to DEC-F018-27, matching
// reads no calendar and the hub writes and reads no opt-in or read-point row.

/** Set to true only by a reviewed change that cites the recorded yes to DEC-F018-27. */
export const CALENDAR_MATCHING_SWITCHED_ON = false;

/**
 * Whether matching is switched on for this backend. `testSwitch` is the start option `calendarMatchingTestSwitch`,
 * which the server accepts only in simulated mode under the test harness.
 */
export function isMatchingSwitchedOn(testSwitch: boolean | undefined): boolean {
  return CALENDAR_MATCHING_SWITCHED_ON || testSwitch === true;
}
