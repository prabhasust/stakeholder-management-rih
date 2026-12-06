# Independent review: pr gate

Pass: 1

Blocking findings: 1

Scope and method. I read E06, `tasks.md`, `implementation-notes.md`, the G6 pack and a sample of the code. I did not read all 386 changed files. **Observed in this session:** `check_gate.py` passes for G3 and G4 (WVR-001 noted); `npm run type-check` is clean; `npm run lint` passes with `token-use: 0 findings`. **Not run:** the test suites and e2e, because the sandbox refused `vitest`. Test results below are **Inferred** from `implementation-notes.md`.

## Blocking
- `specs/050-design-system-and-modern/tasks.md` lines 415 and 418 (T042, T045), and `implementation-notes.md` "Convergence": two tasks are still open, and no run of the whole repository is recorded as green. Notes line 211 records `npm test` with 2 failures and e2e with 2 failures. Notes line 249 says T041 fixed `fs_acc_01` and `design-system-offline` alone. The G6 pack says the final `npm test` had 3 files fail on port 3000 and that e2e was not run. The `register-confirm` failure after `register-archive` has a fix in `tests/e2e/framework-support.ts` that nobody has verified. SC-007 (merged screens unchanged) is therefore only partly evidenced, and AGENTS.md says to run all checks before calling a task done. Fix: free port 3000, run `npm run test:e2e` and `npm test`, record the Observed results in `implementation-notes.md` (T045) and tick T042 and T045. If a failure remains, list it as a known failure for a person to decide.

## Worth fixing
- The `record-doors` `fs_acc_01` failure was fixed by raising the rate limit in the test set-up (notes line 256), not by changing the door. The explanation is plausible: the larger pack added 4 page calls to one sweep, taking it over the 120 per minute per-address limit. Still, it changes an F-013 test's set-up to make it pass. The G6 pack lists it for G5 and I agree a person should confirm it. Check that the raised-limit profile cannot be used by another test or by any non-test path.
- `data/synthetic` and the notes record the 'board column rule', the 'who may add a chip' roles and the eight build states as assumptions (notes "Decisions taken by default"). They are labelled, so they are not blocking. The spec owner must confirm them by approving at G5.
- The loader treats the bare word "network" as refused only in code form (notes, T006 ASSUMPTION). This was a conflict inside the task text. The fail-closed choice for the three hyphenated codes is sound; the person should confirm the bare-word rule.
- No `npm run scan` script exists, and gitleaks and Spectral were not run (G3 condition 5 and P5 are still open). The security scan is only `foundation-scan.test.ts`. A person must run these before release.
- Sandbox-only evidence is not shown: real-store parity for `trust` and the card view, the access probe against real doors, and Teams dark theme in a real tab. Mock results are early warning, not proof (AGENTS.md).
- Some e2e specs skip by mode or by environment variable (`DESIGN_SHOTS`, `STYLE_GUIDE_BUILT`). Each has a reason, and the mode-specific runs have npm scripts. Confirm that the `STYLE_GUIDE_BUILT` skip is false in the full run, so the preview-card and skeleton checks actually execute.
- The human-owned approvals and packs changed on this branch (`governance/approvals/050-design-system-and-modern/G2.yaml` and `G4.yaml`, the G4 pack, the analysis report, and `governance/packs/F-050/`). I took these to be person-written approvals and gate packs, not edits by the builder, and did not verify that. `governance/packs/050-design-system-and-modern/G6-pack.md` is untracked and `governance/packs/F-050/G6-pack.md` also exists. These two G6 packs may duplicate each other; tidy them.

## Checked and found sound
- Code read: `services/bff/src/records/trust-facts.ts` returns words only and never a scope code, never reads the free-text `source` field, and treats an unreadable ring fence or sensitivity as the most restrictive. `style-guide-route.ts` shows the style guide only for the exact modes `simulated` and `sandbox`, and any other value, including a wrong type, is not found.
- Scans of the diff found no `dangerouslySetInnerHTML` or `innerHTML` use in app code, and no network call or real address in app or service code. The `example.test` and `example.invalid` URLs appear only in test inputs.
- `tmp-f050/` scratch files are removed from the branch.
- The token-use check runs in fail mode inside `npm run lint` and reports 0 findings. The notes report the contrast report with 246 rows and 0 failures, and identical pack hashes across two builds (both **Inferred**).
- Plan documents updated by the tasks (CR-F050-01 to -03, F-010, F-013, F-014 contract files) match the G3 conditions listed in `tasks.md`. Scope was cut to the limit of 40 tasks, with the rest moved to F-051 in a documented file.
- The "How to read this change" section exists in `implementation-notes.md` and matches the structure of the diff.
