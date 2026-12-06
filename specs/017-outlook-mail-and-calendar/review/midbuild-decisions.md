# Mid-build decisions (coordinator agent under DLG-001, 5 December 2026)

Written after the coordinator's mid-build review at 20 of 40 tasks. These are written decisions for the implementer
(G10); apply them in the remaining tasks and record each in implementation-notes.md.

1. **Health in down mode (review B2), decided option (a), no mock-spec change:** `health().state` is `unavailable`
   when the TLS connect fails **or** the circuit breaker is open. T-HLT-01 first trips the breaker in down mode
   (using the breaker clock seam, no real wait), then asserts `unavailable`. Update outlook-ports.md lines 22 and 47
   and T036's wording in implementation-notes.md (not tasks.md). Assumption D-9 (down = 503 from a live listener)
   stays a PROPOSAL for re-approval at G5.
2. **Pack version (review B1): not decided mid-build.** Keep the seeds at 2.5.0 on this branch and do not raise the
   F-006 or F-009 schema pins. Record in implementation-notes.md that T019's "npm test passes in full" is not met and
   name the two failing version tests. The coordinator decides the version and the pins at the code gate, together
   with F-014 and F-019, which also change the pack.
3. **Worth fixing, do in the remaining tasks:** read CON03_SUBSCRIPTION_LIFETIME_MINUTES (maximum 4,230); use
   run.time.now() for the mocks' self-throttle; clear or unref the 10 s subscription timer; add the missing OM-02
   tokens and OM-05 assertions to the calendar mock test; replace the git-commit and notes-table reads in
   outlook-mock-seed.test.ts and outlook-seed-files.ts with the generator's own derivation; guard
   applyOutlookClassCaps against items with another target; use Object.hasOwn for the two plain-object lookups;
   correct the Progress log times and show a failing-first run for T020's scan and T014's T-MODE-02; list
   scripts/local-system/start-system.ts under T019; split the long files and nested ternaries (RD-03, RD-04, RD-08)
   or give the reasons in the PR note.
4. Continuing past the T016 stop note to T017-T021 was acceptable: T016 blocks only the version tests, not those tasks.
