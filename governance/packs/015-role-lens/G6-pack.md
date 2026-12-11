Blocked

# G6 pack — F-015 Role lens — prepared by agent for human review

## Outcome: converge run too early — no tasks appended

`/speckit-converge` expects `/speckit-implement` to have finished. It has not: `implementation-notes.md` says the implement
run is **partial**, with T001 to T008 done and T009 to T048 not started (**Observed**: 8 ticked, 41 unticked in `tasks.md`
before this run, plus some untracked T010/T011 work files `data/synthetic/config/role-lens-plan.json`,
`role-lens-items.ts`, `role-lens-volume.ts` that no task is ticked for).
Every gap found is already an existing unchecked task, so appending a Convergence phase would only duplicate T009 to T048.
`tasks.md` is **unchanged** by this run. Run `/speckit-implement` again, then converge.

## Gate check (Observed)
`check_gate.py --feature 015 --gate G4` fails: G3 STALE for `specs/015-role-lens/contracts/role-lens-answer-key.schema.json`.
This is expected: T002 told the implementer to add the optional `inMemory` marker. Other plan documents the notes list as
changed (nfr-verification-plan.md, review/impact.md, five other features' contract files) are likewise T002 work.
`tasks.md` changed by ticking boxes only. A person re-approves G3/G4 at the code gate. G5 PR merge by a human was **not
confirmed** (no G5 pack exists).

## Requirement status (Inferred from `implementation-notes.md` and the task list; code not re-run this session)
| Area | Status | Mode of evidence |
|---|---|---|
| Contract deltas CR-F015-01 to -03 (FR-001, FR-014, FR-017, FR-022) | met (T001, T002, tests reported passing) | simulated, contract files |
| Record-store rule RS-21, `suggestedPerson`, hidden-links answer (FR-016, FR-017) | met at mock and connector level | simulated (mock) — early warning only |
| AI field-mode reader, session mark (FR-013 part, US1/AC7 part) | met at unit level | simulated |
| Answer key and pack (FR-018 to FR-021, US6) | missing / partial (T009 to T011) | n/a |
| Lens rule, doors, web lens, person and organisation pages (US1, US2, US3; FR-002 to FR-012) | missing (T012 to T031) | n/a |
| Suggestion and confirm rules (US4, US5) | missing (T032 to T037) | n/a |
| Door fault, served and budget proof (TS-17, TS-23, TS-24) | missing for doors (store part done) | n/a |
| NFR rows (NFR-001, 002, 003, UX-10, RF-01, AI-06) | not run | n/a |
| Extra | the F-016 contract test list gained F-015's contract file (documented ASSUMPTION); RS-21 id used a third time (documented) | n/a |

## Open points for a person (from `implementation-notes.md`)
- `served-contracts.test.ts` fails until T016 lists `role-lens-bff.openapi.yaml`.
- Draft rule hides only role suggestions of another user's draft (ASSUMPTION; settle).
- Hidden-links `hiddenWithoutRole` case is proved only end to end (T011, T036).

## Still to run by a person in sandbox mode (NFR-INT-11)
Access rules, AI behaviour (suggestion visibility, field modes), report security and Microsoft platform limits cannot be
evidenced from mocks. After implement completes: run `uat.md` UAT-01 to UAT-12 and the real-service access and AI checks.

## Sources used
| Path | Version | Hash (first 12) |
|---|---|---|
| specs/015-role-lens/tasks.md | working copy | not computed |
| specs/015-role-lens/implementation-notes.md | working copy | not computed |
| specs/015-role-lens/spec.md | approved | not computed |
