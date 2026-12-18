# Waiver WVR-SEED-01: version-only seed regenerations need no new person review

**Approved** by the product owner (Prabha Periasamy, prabhasust) as product owner and security lead on 11 Dec 2026, after the cloud delegation retrospective. Drafted by the coordinator agent (claude-coordinator).

- **Rule waived:** the per-generation person review of the synthetic identity seed (F-004 FR-033) and of the change-record seed (F-009 FR-019, FR-020), only for a **version-only** regeneration.
- **Version-only means:** the new seed file is byte-identical to a seed a person has already reviewed (an approved record exists for it) apart from the pack version and the generation or review id. Checked by comparing the two files with those fields masked; any other difference is not version-only.
- **What happens instead:** for a version-only seed, the coordinator agent writes the review record through the driver, never by hand. The record names: the earlier approved record it relies on, both SHA-256 values, the compare result, and reviewer claude-coordinator under WVR-SEED-01. The seed-review check (threat T-30) is unchanged: it still refuses any seed without a matching approved record.
- **What still needs the product owner:** any seed with a change other than version and id (new or changed person, account, group or planned change), and any record the driver cannot verify.
- **Why:** on 10 and 11 Dec 2026, every pack raise needed a person record even when nothing but the version changed. Four features waited overnight (F-024, F-027, F-033, F-037), and F-033 lost two build rounds.
- **Until the driver command exists:** the coordinator drafts the record and the compare result; the product owner commits it, as before.
- **Owner:** the product owner. **Expiry:** at F-036 (pilot readiness) G4, or 31 Mar 2027, whichever comes first.
