# pr gate feedback #1

Coordinator rulings under DLG-001 (most restrictive interim; the owner may overturn).
1. Scope: build all 86 tasks (draft option a). Do T026 to T085 test first, one task per commit, `T### [FR-###] summary`; tick a box only when its task is done; anything else goes in implementation-notes.md.
2. Make the full test run pass: add the named F-022 exclusion lists for the pack 2.31.0 changes (document-pack syn_chk_02 digest; fr_027, fr_032 earlier row unchanged; fr_041 pack version; fr_015 audit entry) as earlier features did (T086); re-run the failed files and access-visibility-routes.test.ts.
3. Write the How to read this change section of implementation-notes.md once the code exists (E06 check 7).
4. Close the worth-fixing items: list the changed Q-026 and Q-032 assistant outcomes (T024); update the F-028 comment in assistant-question-set.ts (SB-06); do not commit test-results/interaction-store-calls.json; the two base type-check errors are fixed on the base (3c8af0981f, merged as 334e789c3f), so re-check them; report scan and spectral as not run if they cannot run.
5. GEN-034 review record: do not write it. Until a person adds it, the suites that need it are reported as not run (draft option b).
6. RS numbering (DEC-F022-10): hold. Do not revert the code to RS-20 to RS-26 (those ids are taken on the base) and do not edit the approved plan documents; record the mismatch in implementation-notes.md for the owner to rule on at G5.
7. Edit no human-owned file.
