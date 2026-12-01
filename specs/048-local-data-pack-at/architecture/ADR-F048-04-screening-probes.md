# ADR-F048-04 — Screening probes make every test-list build exercise every case

- **Status:** proposed (G3)
- **Requirements driving it:** FR-004, FR-008 to FR-014, FR-018, SC-003, SC-004
- **Context:** Every test-list build must record at least one rejection for each reason:
  - exact, partial (all four forms) and collision (both kinds);
  - at least one for a government person and one for an Evoenergy account.
  The rejections must be identical between builds. Random draws do not guarantee this.
- **Options considered:**
  1. `tests/fixtures/name-screening/screening-probes.json` fixes the first candidates of a few named people. The probes and the test list are written together so that each case is hit. After its probes, each person's candidates come from the seeded random stream.
  2. Rely on chance hits against a large test list.
  3. Write the test list after looking at the generator's random output.
- **Decision:** Option 1. Probes apply in every build, so there is one code path. They hold only invented names under the fictional test organisation's list.
- **Consequences:** if a probe or list entry is changed so that a case is no longer hit, the build fails `pack-check-failed screening-coverage`. A supplied-list build accepts most probe names, so its cast differs from a test-list build. Whether that matters is open item OI-01, decided at F-036; nothing is built for it.
- **Reversal:** remove the probes file; the screening still works, and coverage is no longer guaranteed.
- **Sources:** spec FR-014, D-Q9 `f53cef76efd6`; G2 approval notes `0e874ca2e409`.
