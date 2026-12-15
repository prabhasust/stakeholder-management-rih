Blocked — 133 tasks, 0 open critical

# Specification Analysis Report — F-031 Data quality, stewardship and weekly digest (133 tasks, 0 open critical)

**Stage**: analyze (read-only for `spec.md`, `plan.md`, `tasks.md`; none was changed). **Date**: 2026-12-15.
**Role**: B07. **Protocol**: `prompts/analyze-report.md` and the `speckit-analyze` skill.
**Checks run this session (Observed)**: `check_gate.py --feature 031 --gate G3` → GATE CHECK PASSED (WVR-001 note);
`check_prerequisites.sh --json --require-tasks --include-tasks` → spec, plan, tasks present;
`check_traceability.py --feature 031 --stage tasks` → TRACEABILITY PASSED (no requirement without a task, no task
without an ID); `grep -rln createPosition services/bff/src` → no match. No `before_analyze` or `after_analyze` hook is
registered in `.specify/extensions.yml`.

Labels: **Observed** = checked in this session; **Inferred** = reasoned from the text.

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution (P3) | CRITICAL | tasks.md T088, T089; plan.md "If CR-F031-01 is refused"; architecture/CR-F031-01 lines 20-27 | Under option A the tasks keep a **second copy of the group-to-role mapping** in the background service (T088) and change F-006's and F-034's settings doors (`bff/api/access-settings-routes.ts`, `bff/admin/settings-door.ts`, T089) to forward to it. P3: "A second definition, or a change to the existing one, goes through a change request on the owning feature's artifact." The plan's option A section says "CR-F031-01 becomes a change request on F-006 and F-034 for forwarding", and CR-F031-01 itself says option A "needs its own CR on F-006". **No task writes that CR.** T004 writes an ADR only. (Observed) | Add a task before T086: rewrite CR-F031-01 (or raise a new CR) as a change request on F-006 and F-034 for the forwarding. It names the doors changed, the copy kept and why P3 allows it. List it in `implementation-notes.md` for re-approval. Make T089 depend on it. |
| C2 | Constitution (P5) | CRITICAL | tasks.md T004, T086, T088, T102; contracts/digest-notice-job.md lines 6-7, 31-32 | The **notice inputs route** on the background service (`bg/api/routes.ts`, `bg/api/validate.ts`) is a new interface. It has a method, a caller check, four accepted keys, a body and refusals (T086, T102). No contract file defines it. `digest-notice-job.md` ⟨A⟩ says only that the rows "come from the copies the backend forwards", and ADR-F031-07 (T004) is a decision record, not a contract. P5: "Define each new interface in a contract file before implementing it." The AGENTS.md rule ("public API changes need an ADR and a G3 change request") also applies. (Observed) | Add a task after T004 and before T086. It writes the route contract (path, method, caller credential, the four keys and their value shapes, 400/401/403/405/413 replies, no echo of values) in `contracts/` and adds a parse/contract test in the style of T001. List the contract for re-approval at the code gate. |
| C3 | Constitution (P6) | CRITICAL | tasks.md T086, T088, T102; plan.md Constitution Check P6 row, Integration decisions row "Notice job inputs" | The forward from backend to background uses "the backend's service credential" (T086). That is a service-identity write. The plan's P6 row still lists the option B "no-user settings read" (which will not exist) and does not list this use. P6: "Each use is listed in the plan's Constitution Check and refused to user tokens." T102 tests the refusal to user tokens, but no task records the listing. (Observed) | In the same task as C1/C2, record the service use (who, what it may write, refused to user tokens, T102 as the test). Put it in ADR-F031-07 and in a dated plan.md addendum for re-approval. Remove the option B use from the listing as superseded. |
| H1 | Spec ↔ gate decision conflict | HIGH | spec.md FR-009, Story 3 scenario 8, SC-005; tasks.md T055, T123; G3.yaml notes | FR-009 says a mover change "MUST mark them Moved", and SC-005 expects 100% of mover records to show the expected status. Under option A no task builds this. T055 proves only that nothing marks a mover wrongly, and T123 records the gap. The tasks report this honestly, but the approved spec and the G3 ruling disagree. Under A4 rule 4 an agent does not choose between them. This is HIGH, not CRITICAL, because FR-009 has tasks (leaver, rejoin) and the gap is a recorded gate ruling. (Observed) | Before G5 the owner rules: either amend FR-009, SC-005 and Story 3 scenario 8 by a spec change request, or reverse DEC-F031-01 to option B (then CR-F031-01 B and the old TS-13 apply). Keep T123 until then. |
| H2 | Governance (decision provenance) | HIGH | plan.md DEC-F031-01 row ("owner (not delegated, FB3-7)"); CR-F031-01 lines 3-5 ("no agent or coordinator decides this"); spec.md Clarifications "Not delegated (FB3-7)"; G3.yaml (`approver_github: claude-coordinator`, "Coordinator ruling under DLG-001 … owner may overturn") | Option A, which drives T004-T006, T055, T086-T089, T092, T102 and T123, comes from a coordinator ruling. The spec, plan and CR all say this decision is not delegated and stays with the owner. Constitution Part B Article 8.1 says "The approver is not the author or a bot". This analysis does not judge whether the approval is valid; `check_gate.py` passes it. (Observed) | The owner confirms or reverses DEC-F031-01 in writing before `/speckit-implement`. If reversed, the tasks need regenerating for option B. |
| H3 | Underspecification (FR-016, SC-008, P10) | HIGH | tasks.md T088, T092 ("**ASSUMPTION**: a copy is empty until a person saves"), T110; CR-F031-01 line 26 | The copies are held in memory and are empty after every start. After `npm run start:local`, or any restart, the job has no mapping and no defaults. Every user's run then hits T096's "copy missing → no request, one alert", so **0 notices** go out until an administrator saves the mapping and the defaults again. Seeded digest choices are never forwarded. That conflicts with FR-016 ("each hub user with a business role MUST get one notice a week") and SC-008 (100%) in the started system. T092 avoids the problem by replaying saves through the doors, so no test shows it. (Inferred from T086/T088/T092/T096 text) | ADR-F031-07 (T004) must state how the copies are filled at start, or state that they are not and that this is a known gap like OI-F031-DEC01. Add an assertion to T110 for what the started system does with no saves (expected: no notice, one alert). Record it for the owner with H1. |
| H4 | Inconsistency (tasks internal) | HIGH | tasks.md T043 ("a position plus 3 months"), T048, T124; plan.md F-022 row; spec.md FR-004, Story 2 scenario 1 | T043 expects a position created with no review date to get today plus 3 months. No position create door exists (**Observed**: no `createPosition` in `services/bff/src`). T048 builds the create rule for person and organisation only, and T124 hands a position's create-time date to F-022. T043 cannot go green, which invites a weakened test (a P10 breach). The spec's scope-coverage table does not show FR-004's position-at-create part as carried. | Change T043 to test the position period through recertify (T044) and list position-at-create under T124's carried items. Ask the owner to record FR-004's position create as partial (carried to F-022) in the spec's scope coverage. |
| M1 | Inconsistency (plan ↔ tasks) | MEDIUM | plan.md Summary item 4, P3/P4/P6 rows, Integration decisions "Notice job inputs", Project structure (`no-user-settings-reader.ts`, `readNoUserSettings`, RS-38), Simplicity check row "No-user settings read"; tasks.md T005 | T005 puts "Superseded at G3 by option A" notes on three contract/impact files, but not on `plan.md`. The plan still reads as option B in six places, so an implementer reading the plan would build parts the G3 record forbids. | Extend T005 to add the same dated note in `plan.md` at each option B passage, and list it for re-approval (AGENTS.md stale-approval rule). |
| M2 | Task ordering | MEDIUM | tasks.md T048 (Phase 5) vs T061, T064 (Phase 7) | T048 writes `bff/data-quality/data-quality-settings.ts` and relies on "setting cannot be read → create succeeds with no date" (tested in T043). T064 says "Build `data-quality-settings.ts`" two phases later, with its unavailable behaviour tested by T061. Either the module is built twice or T048 builds it before its test (T061). | Move T061 and T064 into Phase 5 before T048, or let T048 create the module and reword T064 as "extend". |
| L1 | Inconsistency (text) | LOW | tasks.md Phase 4 checkpoint ("The screens come in Phase 8") vs line 39 and T063/T068 (Phase 7) | Wrong phase number. | Read "Phase 7". |
| L2 | Stale observation | LOW | spec.md Story 9 "Why" and scenario 4 (pack 2.10.0, Observed 2026-12-08) vs plan.md and tasks T002/T033 (2.30.0 → 2.31.0) | The spec's observed pack version is out of date. The rule ("minor increase of the base branch's version") still holds. | No action needed for implement. Update the observation at the next spec change. |
| L3 | Version drift | LOW | spec.md (constitution 1.4.0) vs plan.md (1.6.0, `b181f3125d7d`, matches the file, Observed) | The spec cites an older constitution. | Note at the next spec change. |
| L4 | Ambiguity | LOW | spec.md NFR-002 ("under normal load") | This is vague on its own, but it is bound by NFR-PERF-02 and WVR-PERF-01, and T115/T121 state the quick-check scope. | None for now. |
| L5 | Evidence open (P5) | LOW | plan.md P5 row; tasks.md T001 | The OpenAPI contract has never been machine-parsed. This is correctly kept open and made the first task. | Keep T001 first. Any finding is fixed before other tasks. |

Overflow: none (14 findings).

## Coverage summary

All FR and NFR IDs have at least one task (Observed: `check_traceability.py` reports no requirement without tasks).
"Partial" marks a requirement where a MUST clause has no building task.

| Requirement | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T007-T011, T034, T041, T063, T067, T069 | |
| FR-002 | Yes | T012, T013, T035, T036, T038, T040 | |
| FR-003 | Yes | T037-T039, T042, T059 | |
| FR-004 | Partial | T014, T015, T017, T043, T048 | Position at create not built (H4); carried to F-022 |
| FR-005 | Yes | T014, T015, T047, T050 | Position screen is F-022's (scope coverage says partial) |
| FR-006 | Yes | T013, T044-T046, T049 | |
| FR-007 | Yes | T014, T015, T051, T058 | |
| FR-008 | Yes | T052, T058 | |
| FR-009 | Partial | T054-T057, T123 | Mover rule not built (H1, OI-F031-DEC01) |
| FR-010 | Yes | T001, T020-T023, T042, T059, T061-T063, T066, T068 | |
| FR-011 | Yes | T063, T066, T068, T072 | |
| FR-012 | Yes | T016, T017, T060, T061, T064, T065 | |
| FR-013 | Yes | T063, T067, T068, T105, T106 | |
| FR-014 | Yes | T016, T017, T060, T065 | |
| FR-015 | Yes | T070-T072 | |
| FR-016 | Yes (at risk) | T004, T086, T088, T092-T094, T099-T102 | H3: no notices after start until saves are forwarded |
| FR-017 | Yes | T073-T075, T078, T079, T081, T082 | |
| FR-018 | Yes | T083, T084 | |
| FR-019 | Yes | T076, T080, T113, T114 | |
| FR-020 | Blocked (not met) | T095, T096, T098, T100, T101 | |
| FR-021 | Yes | T085-T087, T089-T091 | |
| FR-022 | Blocked (not met) | T097-T100 | |
| FR-023 | Yes | T105, T112 | |
| FR-024 | Yes | T108, T109 | |
| FR-025 | Yes | T025, T027-T032 | |
| FR-026 | Yes | T024, T033 | |
| FR-027 | Yes | T025, T027, T033 | |
| FR-028 | Yes | T103-T106 | |
| FR-029 | Yes | T036, T045, T053, T055, T057 | |
| NFR-001 | Partial | T093, T100, T121 | Notice part blocked by DEC-F031-01; 95th percentile deferred (WVR-PERF-01) |
| NFR-002 | Yes | T062, T115, T121 | Quick checks only (WVR-PERF-01) |
| NFR-003 | Yes | T103 | |
| NFR-004 | Yes | T001, T002, T116 | |
| NFR-005 | Yes | T007, T010, T035, T049, T057 | |
| SC-001 to SC-004, SC-006, SC-007, SC-010 to SC-012 | Yes | per tasks.md "Coverage" | |
| SC-005 | Partial | T054, T070, T123 | Mover part not met (H1) |
| SC-008 | Yes (at risk) | T092-T095 | H3 |
| SC-009 | Blocked (not met) | T097, T123 | Blocked by DEC-F031-01 |

**Requirements without tasks**: none. **Requirements with an unbuilt MUST clause**: FR-009 (mover), FR-004
(position at create).

## Constitution alignment issues

- **P3** (C1): second copy of the group-to-role mapping and changes to F-006 and F-034 doors, with no CR task.
- **P5** (C2): new background route with no contract file.
- **P6** (C3): new service-credential write not listed in the plan's Constitution Check.
- **Part B Article 8.1 / FB3-7** (H2): DEC-F031-01 was decided by a coordinator ruling although it is marked
  not delegated. This is for the owner to rule on, not this analysis.
- P10 risk (H4): T043 cannot pass as written. P20: the copies hold settings and choices, not business records
  (spec Reviewer note 1), so no P20 finding.

## Unmapped tasks

None (Observed: "Tasks without trace IDs: none").

## Metrics

- Total requirements: 34 (FR-001 to FR-029, NFR-001 to NFR-005), plus 12 success criteria
- Total tasks: 133
- Coverage: 100% (34/34 have at least one task); 2 partial (FR-004, FR-009)
- Ambiguity count: 1
- Duplication count: 0
- Critical Issues Count: 0 open (133 tasks, 0 open critical) in this build (C1 to C3 were 3 at the first analysis; each is now closed by the tasks gate
  update below, and the work they describe is blocked, not built)

## Update after tasks gate feedback #1 (2026-12-15)

Coordinator ruling under DLG-001 (most restrictive interim; the owner may overturn). `tasks.md` now has 133 tasks.

| Finding | State | How |
|---|---|---|
| C1 (P3, no CR task) | Closed for this build | T132 added, blocked by DEC-F031-01; the copy it covers is not built |
| C2 (P5, no route contract) | Closed for this build | T133 added, blocked by DEC-F031-01; the route is not built |
| C3 (P6, service credential not listed) | Closed for this build | ADR-F031-07 and the dated `plan.md` addendum say: no service credential, no copy of the mapping, the P6 option B use not approved |
| H1 | Open, owner | FR-009 mover rule, Story 3 scenario 8 and SC-005 recorded as partial and carried, not claimed (T123) |
| H2 | Open, owner | DEC-F031-01 was a coordinator interim; the weekly notice machinery (T086, T088, T089, T092 to T102) is blocked until the owner decides |
| H3 | Closed for this build | No copies are held, so no start-up gap; FR-016 and SC-008 are recorded as **not met** (T123) |
| H4 | Closed | T043 no longer tests position create; the position period is tested through recertify (T044); position-at-create is carried (T124) and FR-004 position create is recorded as partial |
| M1 | Closed | T005 now also puts the dated note at the option A and B passages of `plan.md`; the addendum is written |
| M2, L1 | Closed | T061 and T064 now sit in Phase 5 before T048 (ids kept); the checkpoint says Phase 7 |

The task count (133) stays an open item for the owner; scope is not split.

## Next actions

- **`/speckit-implement` may start for the unblocked tasks.** The blocked set (T086, T088, T089, T092 to T102, T132, T133)
  is not built until the owner decides DEC-F031-01. A person re-approves the plan changes at the code gate.
- C1-C3 (history): the first analysis asked for a CR on F-006 and F-034, a route contract and the P6 listing. They are now
  T132, T133 and the ADR with the plan addendum.
- H1, H2: the owner confirms or reverses DEC-F031-01 in writing. If it is confirmed, they decide how FR-009, SC-005 and
  Story 3 scenario 8 are amended (spec change request) or accepted as a recorded gap.
- H3: decide in ADR-F031-07 what the started system does before any save, and test it (T110).
- H4, M1, M2: edit T043, T005, T048/T061/T064 as recommended.
- LOW items: no action before implement.

Would you like concrete remediation edits for the top 6 findings (C1-C3, H3, H4, M2)? None is applied without your
approval.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/031-data-quality-stewardship-and/spec.md` | G2-approved | `da35b4f06d32` |
| `specs/031-data-quality-stewardship-and/plan.md` | G3-approved | `d21a2dff3a22` |
| `specs/031-data-quality-stewardship-and/tasks.md` | awaiting G4 | `8783628c5083` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/approvals/031-data-quality-stewardship-and/G3.yaml` | 2026-12-15 | as cited in tasks.md (`8bef5f4e0e2e`), not re-hashed |
| `specs/031-data-quality-stewardship-and/architecture/CR-F031-01-no-user-settings-read.md` | G3 text | not hashed (read for lines 1-45) |
| `specs/031-data-quality-stewardship-and/contracts/digest-notice-job.md` | G3 | `320e8f3bff24` (G3 record) |
| `prompts/analyze-report.md` | Unversioned | `32fb37175111` |
