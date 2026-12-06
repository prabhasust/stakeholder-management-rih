// The seeds a person reviews (F-004 FR-033, F-009 FR-023): the identity seed and F-009's change records. A pack version bump
// alone must not regenerate them, because each regeneration needs a new review record in governance/approvals/, which only a
// person may write. Until then they stay as the last reviewed generation made them.
//
// held at the reviewed generation until the GEN-014 / GEN-009-R4 review records exist
export const HELD_AT_REVIEWED_VERSION: Readonly<Record<string, string>> = {
  "sys-001": "2.7.0", // GEN-013, reviewed
  "sys-001-changes": "2.7.0", // GEN-009-R3, reviewed
};
