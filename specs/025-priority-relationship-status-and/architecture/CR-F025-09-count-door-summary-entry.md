# CR-F025-09 — The count door writes the one summary entry (the coordinator's "CR-F025-05")

**Status**: Proposed, for the code gate (G5); **the product owner, as security lead, checks the count door's entry at the code
gate.** **Owning feature**: F-051 (count door, T-51-07); F-025 FR-008. Decision: PR feedback 1, item 2, options (b) and (c),
decided by the product owner as security lead on 10 Dec 2026. The feedback called this CR-F025-05; that number was already used
(navigation), so this record is CR-F025-09.

## The clash

F-025 FR-008: a request that returns assessment values writes one access-log entry (field names and a count, no value). F-051
T-51-07: the count read leaves the list's trace. Once the list wrote one summary entry in place of per-table entries, the count
door's per-table entries no longer matched it.

## Change

- `countByOrganisationTypeDoor` (`services/bff/src/api/register-doors.ts`) runs inside `asOpinionRead`. For a caller who holds
  the column profile it writes the same one entry as the list: field names `statusRating`, a count of the cards it counted
  (stakeholders plus organisations), no value. For anyone else it keeps the entry F-051 wrote, as the list does. When the entry
  cannot be written the reply is `log_unavailable` (503), as before.
- Tests updated to compare with the new trace and to check the count and that no status word is in the entry:
  `tests/security/theme-threats.test.ts` (T-51-07) and `tests/unit/register/count-by-organisation-type.test.ts` (two tests).
  Nothing else was weakened.

## They still fail when they should (Observed, planted and reverted)

- Count door writes nothing (summary always undefined): 3 tests fail ("the count door writes the same one entry").
- Count door writes a value (`["statusRating", "cooling"]` as field names): 2 tests fail, same message.
