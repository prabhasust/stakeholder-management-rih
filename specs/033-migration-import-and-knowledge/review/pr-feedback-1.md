# pr gate feedback #1

G5 (code) returned for F-033 Migration import and knowledge capture by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-033), 11 Dec 2026. 16 of 107 tasks built; pr review blocking 1 (not a feature delivery) is agreed. Build the open tasks in this revise round.

Decisions (record each under Decisions in implementation-notes.md; re-approved at the code gate):
1. BLOCKED CON-08 columns: option B. CR-F033-01 covers the F-005 contract file specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml: add the migration batch and row columns and the srih_sessionproposal table there, with x-canonical mappings, the same way F-018 and F-021 added theirs. Change only what F-033 needs; record it as CR-F033-01 part F. Then T005, T009, T010 and every task that stores batches, rows, sessions or proposals are unblocked.
2. New pack item kinds: CR-F033-06 covers the F-003 contract schemas that list pack item kinds; add notes-page, workbook, aria-row and session-transcript (and only those) there.
3. Pack raise: do what each pack raise does (look at F-026 commit 7e19620da): the F-006 and F-009 schema pins, tests/helpers/pack-version.ts, the capture-pack PACK_VERSION. Take the next minor after the pack on this branch. The final number is set when the base is merged at the code gate, so do not wait for other features.
4. Earlier-row-unchanged checks (commitment-pack fr_032, relationship-pack fr_027, framework-pack-items syn_seed_01, local-pack, seed-routing): give them the narrowest exemption that leaves out F-033 rows only, as capture-pack already does; never loosen a check for earlier rows.
5. Contract gaps in F-033 own contracts: add the missing 403 and 400 declarations to the operations listed in implementation-notes, and the editedValues limits from threat-model T-05. no-text-found stays as the data model says (page created with the note, counted in created); no contract change.
6. Prohibited-column list: keep the ASSUMPTION as listed; it goes to the compliance owner at the code gate.
7. Still held for the security lead: CR-F033-02 part E and CR-F033-05 (the AI part). Build everything else; leave those tasks unticked with a line saying why.
8. tests/system/access-probe-records.test.ts timing out at 600 s is not caused by F-033: the base raised that limit to 900 s (commit 8b299fe76b, F-026); it arrives with the base merge at the code gate. Do not change that test here.
Test first, one task per commit, tick in the same commit. Run the earlier pack and seed suites after each data task and clear what this work broke before ticking.
