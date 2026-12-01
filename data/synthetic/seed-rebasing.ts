// Relative-date rebasing metadata for FR-019 and SYN-SEED-03.

/** Returns a rebasing rule that keeps Canberra relative dates stable. */
export function createSeedRebasingRule(relativeOffset: number): {
  rebasingRuleId: string;
  timelineAnchor: string;
  relativeOffset: number;
  localTimeRule: "Australia/Sydney";
} {
  return {
    rebasingRuleId: `rebasing-${relativeOffset}`,
    timelineAnchor: "T",
    relativeOffset,
    localTimeRule: "Australia/Sydney",
  };
}
