# pr gate feedback #7

PR gate, round 7: sent back by the coordinator under DLG-001. Gate suite F-042-20261219T014128-7722 at 78589471191, compared by test case with the reference and re-run alone (Observed). Every failure but one is a timeout, a start-up test under load or a known base failure. The exception is the one below. Do not merge the base and do not renumber.

1. tests/unit/f009-pack.test.ts, TS-F009-GEN-02, fails alone on sdd/F-042 in two cases:
   - "FR-023 two builds give byte-identical change records and answer key, equal to the committed files": the in-memory build (tests/helpers/directory-build.ts, builtDirectoryPack) differs from the committed data/synthetic/seeds/sys-001-changes.json.
   - "FR-023 each committed file is byte for byte what the generator builds": tests/scenarios/f009/every-change-kind.yaml differs.
   `npm run generate` on the branch changes no tracked file (Observed), so the committed files match the full generation but not the test helper's build.
   - Find the difference: write the helper's build to a temporary file and diff it with the committed files.
   - Run the same case on the base commit ce3828c29ce, in a separate clean checkout. Do not run it from the main checkout: vitest there also collects the copies under .sdd/worktrees/.
   - If the base passes, F-042 caused it, most likely through its own-G commitment or its round 5 due-date change reaching the directory change records. Fix the generator so the helper's build and the committed files agree again, then regenerate.
   - Do not change the test, the helper or the committed files by hand to make them agree. If the base fails the same case too, record the base run as Observed in implementation-notes.md and change nothing.
2. Run f009-pack, identity-seed-rebasing, records-offline and the four files of round 6 alone, and record each result as Observed.
3. Commit by cause (`T### [FR-###] summary`). Nothing goes under test-results/. Record build, lint and type check as Observed. Record gitleaks as "not run: coordinator gate suite".

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
