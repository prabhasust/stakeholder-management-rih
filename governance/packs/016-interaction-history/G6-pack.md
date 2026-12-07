# G6 pack — F-016 interaction history — convergence — prepared by agent for human review

**Blocked.** F-016 has not converged: 1 critical, 12 high, 7 medium and 1 low gap, appended as **Phase 15, T041 to T061**.

Stage: converge (B09), 2026-12-07. The agent approves nothing. No commit, push or pull request.

## 1. What you are approving

Nothing yet. These are the files to read.

| File | SHA-256 (12) | Note |
|---|---|---|
| `specs/016-interaction-history/spec.md` | `5e899892bce6` | Approved, unchanged |
| `specs/016-interaction-history/plan.md` | `0981013fa7a1` | Approved, unchanged |
| `specs/016-interaction-history/tasks.md` | `f3faa28f2c17` | Phase 15 appended; the G4 approval is now stale |
| `specs/016-interaction-history/uat.md` | `2fe0463d9115` | New draft; people run it |

## 2. Summary

- The feature is largely built and served: the 12 doors, both timelines, the form, confirm, removal and the pack.
- A soft-deleted or archived interaction can still be read through the older record routes (T041).
- The form cannot pick an added type, offers wrong-side roles, drops a person with no role and uses the browser's time zone.
- A confirmed interaction can end up breaking the confirm rule, and role or person filters can wrongly show nothing.
- Several access and fault tests check much less than their names and tasks say, so green runs overstate the evidence.

## 3. Trace coverage

`check_traceability.py --feature 016 --stage implement`: passed (Observed). It shows that a test names each ID, not that
the requirement is met.

| Result | Requirements |
|---|---|
| Met (simulated) | FR-001, 002, 003, 005, 007, 009, 020, 022, 025, 030, 033, 034; NFR-001; SC-007, 008, 010 |
| Partial | FR-004, 006, 008, 010 to 019, 021, 023, 024, 026 to 029, 031, 032, 035; NFR-002, 003; SC-001 to 006, 009, 011 to 013 |
| Missing | none as a whole requirement |
| Extra | `tests/unit/zz-debug-t016.test.ts` (T060) |

| Story | Acceptance scenarios not met (all others met in simulated mode) |
|---|---|
| 1, 2 | 2 sc. 4 not exercised (T058); archived people (T055) |
| 3 | sc. 3 (T044), sc. 11 in part (T047); FR-014 "update shared" waits on DEC-F016-07 |
| 4 | sc. 4 (T047, T053), sc. 6 (T045, T048) |
| 5 | sc. 1 (T042, T046) |
| 6 | sc. 1 and 5 for calendar events (DEC-F016-09) |
| 9 | sc. 1 (T043), sc. 2 (T048) |
| 10 | sc. 1, 6 in part (T050, T052, T058) |
| 11 | sc. 5 (T041) |
| 7, 8 | none found |

"Met" rests on the builder's recorded test runs and on reading code. The agent did not run the tests (section 7).
SC-007 is met against the answer key, which expects calendar events not to open.

## 4. Review results

No E-review was started by a person. Three read-only reviewer subagents assessed backend, screens, and tests and pack.

| Sev | Task | Finding | Agent check |
|---|---|---|---|
| Critical | T041 | Removed interactions readable by `/records/interaction/{id}` and `includeArchived=true` (FR-035, P7) | verified in code |
| High | T042 | Keyword filter searches `notes`, an opinion field | verified |
| High | T043 | Added or internal-only types cannot be picked | verified |
| High | T044 | Roles of both sides offered | verified |
| High | T045 | Type-only change skips the confirm rule | verified; hidden and archived people cases not checked |
| High | T046 | Filtered page can be empty with no cursor while matches remain | verified; multi-chunk skip inferred |
| High | T047 | A person with no role chosen is dropped on save | verified |
| High | T048 | A held retired role or topic blocks the edit | verified |
| High | T049 | Form time is the browser's, not Canberra | verified |
| High | T050 | Canary item holds no canary phrase; sweep covers one door | verified |
| High | T051 | Draft, removal and masking tests skip named surfaces | not checked (reviewer read the tests) |
| High | T052 | Fault tests cover two of twelve doors | verified for the fault file; source cases not checked |
| High | T053 | Confirm refusal does not name the rule (`data-model.md` §6 says field only; the spec wins) | verified |
| Medium | T054 | Interaction page is not built on F-013's record page; nested `main` | verified; appearance not viewed |
| Medium | T055 | Organisation timeline may drop archived people's history | not checked |
| Medium | T056 | Wrong empty-filter message; no Reload; Cancel lands on "not ready" | message and Cancel verified |
| Medium | T057 | All teams and levels offered | verified |
| Medium | T058 | Weak or absent pack cases | moved branch verified; others not checked |
| Medium | T059 | Ring-fencing rows say "not yet built"; release notes overclaim | verified |
| Medium | T060 | Leftover debug test rewrites a tracked file | verified |
| Low | T061 | Impossible date may give a server error | not checked |

Not turned into tasks, for the reviewer: access log writes one entry per store call, not per request (FR-011; not
checked); retrying a successful restore may answer 400 (not checked).

## 5. Decisions and open questions

| # | Question | Owner | Agent's suggestion |
|---|---|---|---|
| Q1 | `getInteraction` makes 8 store calls, budget 7 (2 tests red) | tech lead | Change the figure to 8 |
| Q2 | T043, T044, T047, T053 need contract additions | tech lead | One change request, approved before implement runs |
| Q3 | Calendar-event sources (DEC-F016-09, CR-F016-06) | product owner | Decide before release |
| Q4 | May an Engager update "shared" interactions (DEC-F016-07)? Is DEC-F016-12 closed? | product owner | |
| Q5 | G5 is not approved and no PR is merged. This run carried on, as F-010 and F-013 convergence did | tech lead | Confirm the order |
| Q6 | The owner's timeline and selected-interaction pattern (`design/design-system.md` §12, branch `sdd/F-051`) is not in this checkout and was **not assessed**; no screenshot review exists | product owner | Review at 1440×900 and 390×844 (UAT-13), or leave theming to F-051 if F-016 merges first |

## 6. Changes since last approval

- G3 is STALE for `data-model.md`, `research.md`, `threat-model.md`, `contracts/interaction-bff.openapi.yaml` and
  `contracts/interaction-answer-key.schema.json` (Observed). Approved tasks touched each file, so convergence carried on.
- One change inside the contract was **not** asked for by a task: `EntryPerson.roles` `minItems` 1 to 0 (T017). Please
  judge it when re-approving.
- G4 is stale because Phase 15 was appended.
- Other features' contracts and tests changed during build; see `implementation-notes.md`.

## 7. Agent self-check

| Check | Result | Evidence |
|---|---|---|
| build (foundation validation), lint, type check | passed | Observed |
| tests, browser tests, performance | **not run** here; the run would rewrite tracked files | Last builder run: 6,543 passed, 9 failed, 1 file not started |
| secret scan | **not run** (`gitleaks` not installed, per the builder) | |
| residency, Graph scopes, baseline hashes, traceability | passed | Observed |

Of the builder's 9 failures, 2 are Q1; the builder infers the rest are ports in use, load and a time limit
(`records-offline`). None of that was confirmed here.

**Mode: simulated only.** Mock results are early warning, never proof (NFR-INT-11). A person must still run in sandbox:
access rules for drafts, removal, scope and column security (including that keyword search cannot match a hidden
column); the CON-08 list options, change sets and restore (OI-F016-01, -02); "View source" for mail and documents, after
the on-behalf-of exchange (OI-F017-03); performance on the real store.

Also open for a person: RC-F016-RL reading level; GEN-014 and GEN-009-R4 reviews (two seeds held at 2.7.0); OI-F016-08;
installing `pipeline/proposed/ci-f016-additions.yml`.

Rules followed: A1, A4, A6, G09. No code or human-owned file edited. Written: Phase 15 of `tasks.md`, `uat.md`, this
pack. No stop event. No injection suspect.

## 8. Recommendation (the agent's, not a decision)

**Do not approve G6.** Decide Q2, run `/speckit-implement` for T041 to T061 (T041 and T042 first), then converge again.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | G3-approved | `0981013fa7a1` |
| `specs/016-interaction-history/tasks.md` | with Phase 15 | `f3faa28f2c17` |
| `specs/016-interaction-history/implementation-notes.md` | as on this branch | `cc2abe97d383` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
