# Independent review: pr gate

Pass: 3

Blocking findings: 0

Scope and method. This is a later pass. I read pass 2, then reviewed what the pack 2.9.0 rebase round changed (`git diff 0f2e5e4 HEAD`, 69 files, against `review/pr-feedback-2.md`). **Observed in this session:** `check_gate.py --gate G4 --feature 050` passes (waiver WVR-001 noted). I read the diffs of `RegisterBadges.tsx`, `assistant-question-set.ts`, `pack.json`, `directory-changes.json` and the three contract schemas. I computed SHA-256 of `data/synthetic/seeds/sys-001.json` and `sys-001-changes.json`; both match the values in `implementation-notes.md` (`0b312d38…`, `6e0e86d2…`). **Not run by me:** the test suites, e2e, build and lint. Their results are **Inferred** from `implementation-notes.md`.

## Pass 2 findings
- `&&<span` missing space in `RegisterBadges.tsx`: **fixed** (diff shows the space added).
- Contrast report not re-measured after the nav tokens: **fixed**. The notes record `npm run tokens:contrast` allPass true, 246 rows (Inferred; not re-run by me).
- The other pass 2 items (sandbox-only evidence, no `npm run scan`, assumed defaults, BRU-12 and BRU-14 carried to F-051) are unchanged and stay with the approver.

## Blocking
None.

## Worth fixing
- **No whole-repository green run exists on the rebased branch.** The notes record `npm test` at 80 failed and 6073 passed, and `npm run test:e2e` not run to completion. All 80 failures are attributed to the missing GEN-015 and GEN-009-R5 review records, and a person writes those records. The attribution is plausible and matches `pr-feedback-2.md` item 3, so I do not call it blocking. But the pass 1 standard (e2e 532 passed, `npm test` all green) is not met for the rebased code. Fix: once the two records are written, re-run `npm test` and `npm run test:e2e` before merging, and treat any failure as new. This is the one thing the approver should insist on.
- `tests/infra` (6 bicep tests) timing out at 5 s and `tls-web-dev-server` failing on port 5173 are reported as not caused by this change (`infra/` identical to base; a stray process holds the port). The claim for `infra/` is checkable and plausible; the port claim depends on the machine. Re-run them on a clean machine with the other suites.
- `data/synthetic/assistant-question-set.ts` (`isDesignSystemCase`, new regex `^PACK-[A-Z]{3}-5\d{3}$`): the generator now leaves F-050's design-system meetings out of the assistant's six-week question, so it stays at 46 sources and 9 parts as in the base. The comment says why, no limit was raised, and the fix matches `pr-feedback-2.md` item 4 ("fix what the merge breaks, never loosen a check"). Two small gaps: the id pattern is a convention, not a named constant tied to F-050's pack, so a later pack with another `5nnn` item would also be dropped silently; and I found no test that names this exclusion (only `design-system-pack.test.ts` mentions the ids), so a regression would show only as a source-count failure. Fix: add a one-line assertion in `assistant-seed.test.ts` that the six-week question names no `PACK-*-5nnn` source.
- Two contract files outside F-050 (`specs/006-access-model/contracts/access-answer-key.schema.json`, and two under `specs/009-…/contracts/`) changed only in the `packVersion` const and titles. The notes say a person re-approves them at this gate. They are not on the human-owned list, so this is not a control breach, but the approver should expect G3 or G4 to show STALE for them.
- Carried over: sandbox-only evidence (real-store parity, access probe against real doors, Teams dark theme in a real tab); gitleaks and Spectral not run; no `npm run scan` script.

## Assumed defaults for the approver
| Default | Where | Effect of approving |
|---|---|---|
| Pack version is 2.9.0, with `GEN-009-R5` and `GEN-015` as review record ids | `pr-feedback-2.md`, notes | The approver or product owner must write both approval records; without them every system-start test fails |
| Design-system cases are excluded from the assistant six-week question | `assistant-question-set.ts` | Answer key stays as in the base: 46 sources, 9 parts |
| Page heading kept as the one `h1`; sensitivity badge once per record page; `record-doors` under the raised test-only rate-limit profile; offline suites split into more wrappers | pass 2 table | Unchanged from pass 2 |

## Checked and found sound
- The seeds differ from the base only in `packVersion`, `generationId` and `reviewRecordId`, as the notes state; the hashes I computed match the notes.
- `pack.json`, `directory-changes.json` and the three schemas change by version literal only; no other field moved. No `governance/approvals` file was written by the run, as instructed.
- The only application-code change in this round is the one-character `RegisterBadges.tsx` fix. No secret, region, real data, Graph scope or connector mode appears in the diff.
- No human-owned file (`governance/**`, `.github/**`, `.claude/**`, `AGENTS.md`, `CLAUDE.md`, `prompts/**`) differs between `0f2e5e4` and HEAD, so the run did not touch them.
- Gate before this one: G4 checked and passing.
- A "How to read this change" paragraph for this round is in `implementation-notes.md`.
