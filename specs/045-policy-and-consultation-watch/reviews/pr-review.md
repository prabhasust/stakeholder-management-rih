# Independent review: pr gate

Pass: 5

Blocking findings: 0

## Gate state (first item)
- G3 is expected STALE for the plan documents and contract the tasks told the implementer to update (`plan.md`, `research.md`, `contracts/policy-watch-ui.md`, `architecture/change-requests.md`, all changed for CR-F045-14). A person re-approves them at this gate. I did not run the gate check for G5.
- Base drift (files that differ only from the base branch) is not a finding.

## Earlier findings
- Pass 4 blocking (F-045's `summarySections` replacing F-025's on the person page): **fixed.** `record-page-slots.ts` has a new optional `linkedSections` slot; `PersonRecordPage.tsx` draws it after `summarySections`; `IssuePage.tsx` draws it after its own; `policy-watch-registrations.tsx` registers in `linkedSections` for `person` and `srih_issue`. The merge of `summarySections` is unchanged and no other feature's registration was touched. Read in the diff.
- Pass 4 "worth fixing": nothing committed (still true); `test-results/` not restored (still true, see below); the `shell-frame.spec.ts` failure is now ruled a base failure by the coordinator (feedback 4, ruling 2), so closed; traceability FS-R3-03 unchanged; root notes duplicate: **fixed** (the duplicate fix-failures section is removed from the root `implementation-notes.md`).

## Blocking
None.

## Worth fixing
- **`test-results/` is still not restored.** `git status` shows deleted and modified files there (`contrast-report.json`, `register-performance.json`, `themed-performance.json`, and others). Feedback 4, ruling 3 asks for `git checkout HEAD -- test-results` as the very last step. Run it and commit nothing under it.
- **Nothing is committed.** The slot change, the new test, `pr-feedback-4.md` and the notes are all uncommitted or untracked. Commit as `T### [FR-009] summary`, and add `person-page-both-sections.test.tsx`.
- **Typo in the new test's name** (`person-page-both-sections.test.tsx:27`): `"CR-F045-14the person page…"` is missing a separator, for example `CR-F045-14: the person page…`.
- **The new test uses a stand-in for F-025's section**, not F-025's real registration. It does prove the two slots do not replace each other, and it would fail if F-045 went back to `summarySections`. UI-02 in `register-list-and-pages.spec.ts` is the check with the real registration. I did not run it. A person should see it pass.
- **Bundle size.** The implementer's last recorded margin was 2 bytes (179,998 against 180,000). The slot change should have added only a few bytes to the first load, since the section is lazy. I did not run the build or `bundle-size`; confirm the reported size in the pack.
- **Traceability script still fails on FS-R3-03** (carried by T110). A person decides whether it counts as covered.
- **A person's steps before G5:** Spectral, the secret scan (gitleaks), a `--changed` run on an idle machine (T035, T113, T117, T118). Not run by me.
- **Evidence is simulated only.** Access rules, ring-fencing and receipt reads count from sandbox (NFR-INT-11); `sandbox-handoff.md` and `uat.md` cover this.

## Checked and found sound
- **Observed (by me, this session):** `vitest run` on `person-page-both-sections.test.tsx` and `slots.test.tsx`: 2 files, 4 tests, all pass. The slot tests now assert on `linkedSections` and that nothing is registered for other tables, and after removal.
- The CR is numbered 14 because CR-F045-05 is already F-034's row; the notes and plan explain this. It is recorded in `change-requests.md`, `plan.md`, `research.md` R-12 and `policy-watch-ui.md`.
- The change is additive and stays in the three files the ruling named plus F-045's own. No budget or ceiling was raised.
- No secrets, regions outside Australia, real data or live connectors seen in the diffs read. The run touched no human-owned file beyond what the tasks name.
- I did not run lint, type check, build, or the browser specs. Those results are the implementer's record, not mine.

## Assumed defaults for the approver
| Default | Where | Effect |
|---|---|---|
| An administrator need not see the responsible person's id in settings (shown as "not shown") until a name can be shown | `implementation-notes.md`, round 3 ruling 6 | Stricter data handling; no control weakened |
