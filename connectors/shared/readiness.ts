// Whether a wider-backend connector may send or read anything yet (F-042 FR-002, FR-018, NFR-ARC-02; data-model section 1).
// A connector is blocked until the catalogue records an approved data class (OI-01) and an Australian processing
// location (NFR-ARC-02). The answer is worked out from the catalogue record each time it is asked, never cached, so a
// person's change to the catalogue takes effect on the next call.

/** The two texts a blocked connector gives, written once so a screen, a log and a test say the same words. */
export const BLOCKED_NO_APPROVED_DATA_CLASS = "blocked: no approved data class (OI-01)";
export const BLOCKED_LOCATION_NOT_RECORDED = "blocked: processing location not recorded in Australia (NFR-ARC-02)";
/** The text of a load of more than 5,000 records (LOAD-SIZE); used by the warehouse connector. */
export const REFUSED_LOAD_TOO_LARGE = "refused: more than 5,000 records in one load (LOAD-SIZE); nothing was sent";

export interface ConnectorReadiness {
  state: "ready" | "blocked";
  /** Present only when blocked. */
  ruleId?: "OI-01" | "NFR-ARC-02";
  /** One of the two BLOCKED_ texts above; present only when blocked. */
  reasonText?: string;
}

/** The part of a catalogue record that decides readiness. */
export interface ReadinessInput {
  approvedDataClasses: string[];
  processingLocation: string | undefined;
}

/** `Australia`, optionally followed by ` geography` and ` (NFR-ARC-02)`: the spellings the catalogue uses today. */
const AUSTRALIAN_RESIDENCY = /^Australia( geography)?( \(NFR-ARC-02\))?$/;

/**
 * The processing location a catalogue `residency` text records. Anything that is not clearly Australia gives
 * `undefined`: a placeholder such as `<must be Australia>`, "Australia or New Zealand", "New Zealand" or no text.
 * Not recorded means not allowed (P-01), so the doubtful cases fail closed.
 */
export function processingLocationOf(residency: string | undefined): "Australia" | undefined {
  return residency !== undefined && AUSTRALIAN_RESIDENCY.test(residency) ? "Australia" : undefined;
}

/** OI-01 is checked first: with no approved class, the location does not matter yet. */
export function readinessOf(record: ReadinessInput): ConnectorReadiness {
  if (record.approvedDataClasses.length === 0) {
    return { state: "blocked", ruleId: "OI-01", reasonText: BLOCKED_NO_APPROVED_DATA_CLASS };
  }
  if (record.processingLocation !== "Australia") {
    return { state: "blocked", ruleId: "NFR-ARC-02", reasonText: BLOCKED_LOCATION_NOT_RECORDED };
  }
  return { state: "ready" };
}
