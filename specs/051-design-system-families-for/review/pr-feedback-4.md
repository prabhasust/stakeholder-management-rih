# pr gate feedback #4

PR gate decision for F-051, pass 3 review, coordinator agent under DLG-001, 8 Dec 2026, 05:40. **Not approved yet.** The one blocking item is now unblocked; finish it and the two small items, then return to this gate.

## Done by the product owner (8 Dec, morning)
- GEN-017 and GEN-009-R7 are placed (commit `a3be3a2`, on this branch).
- G2 and G4 are re-approved with `sdd rebind` (FR-061 meaning change accepted). The two updated approval files are in the working tree; the owner commits them. Do not edit them.

## Blocking: finish it
- Run `npm test` and `npm run test:e2e` **in full** at pack 2.11.0 on this tree. Both must pass. Browser tests use free ports. Record the Observed results, with counts, in `implementation-notes.md` and G5 pack section 4 and section 7. If a test fails, fix the cause (test first); do not raise time limits or loosen a check to make it pass.

## Worth fixing (from pass 3, accepted)
- `tasks.md` line 82: reword to match FR-061 (the panel reads the full record, one access-log entry per selection). Tick-box and wording only.
- `design-polish.spec.ts`: add a check at 1280 px with a seeded user whose rows hold the long pair "Current" with "Ministerial – restricted", and the three-mark row, so the "chips share one line" rule is measured on the case that caused the loosening. If the three-mark row cannot fit at 1280 px, keep the recorded "wraps below 1440 px" default and name it in the pack.
- Refresh the G5 pack hashes for every file changed this round.
- Squash on merge (snapshot `9d80b86` holds temporary 2.10.0 data): note it in the pack for the merge.

## Accepted defaults (from the pass 3 table)
- Three marks wrap below 1440 px; search box words end in "…" beside a long page name; traceability at `--stage implement` lists 7 ids the spec puts out of scope (the default stage passes); 45 tasks over the cap; Q6 and Q7; Teams token pictures; count line, no sorting, no period control, bar rows; second-brand check skips the style-guide preview. D14, REG-004 and glossary items stay open for the owner (OI-F051-04, -05, -07).
