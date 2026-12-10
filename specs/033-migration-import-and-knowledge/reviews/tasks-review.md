# Independent review: tasks gate

Pass: 1

Blocking findings: 2

Reviewed: `tasks.md` (107 tasks), `analysis.md`, against `plan.md`, `test-strategy.md`, `architecture/change-requests.md`, `G3.yaml`, with E05 and the tasks items of `prompts/author-self-check.md`. Gate check `G3` for F-033: **Observed** `GATE CHECK PASSED` (WVR-001 noted). I relied on that record.

## Blocking
- `tasks.md:18` (and T009 to T014, T032, T063, T065, T075, T077): the list says the seven change requests "are Proposed and decided at G3 (the G3 approval is the decision to build them)". **Observed** this is not so. `architecture/change-requests.md` (lines 9, 26, 43, 56, 68, 75, 91) and ADR-F033-01 to 07 all still read "Proposed". `change-requests.md:4` says each is "decided by a named person at G3", but `plan.md:240` only lists the ADRs as "Proposed", and `G3.yaml` hashes neither file and has `conditions: []`. CR-F033-02 part E narrows a security control (engager export) and CR-F033-05 changes body limits. DLG-001 does not delegate security-control changes. The tasks therefore claim an authority nobody has recorded. Separately, T063 edits another feature's approved contract (`specs/018-capture/contracts/capture-bff.openapi.yaml`), which `tasks.md:21` says is a stop. Fix: replace the claim at line 18 with a plain statement that CR-F033-01 to 07 need a person's recorded acceptance, bound to the file hashes, before T009 and every other CR task. Name CR-F033-03 as an explicit exception to line 21 for T063. Alternatively, make that acceptance a G4 approval condition that blocks the CR tasks until it exists.
- `tasks.md` header and Phases 5 to 11 against `G3.yaml` notes: the approval note says "the build waits for F-020", and **Observed** that `specs/020-*` does not exist and `features.yml` still has `depends_on: [F-014, F-016]`. The tasks build now and hold the AI part (DEC-F033-01). The held approach is consistent with the plan. It contradicts the approval note, and no document says which one governs (analysis H1). A person must decide this, and the tasks leave it open. Fix: add a short "Decision needed at G4" line that states both options (build now with the AI part held, or wait for F-020) and the default taken. The G4 approver then confirms it by approving.

## Worth fixing
- Q5 "final" (`tasks.md:30`; analysis H3): the spec says Q5 belongs to the product owner and is not delegated. **Observed** there is no decision record in `governance/decisions/`. Option A is the most restrictive, so the build is safe either way. Word it as "interim A, owner to confirm" in T002 and T106.
- Task count (`tasks.md:32`; analysis H4): 107 tasks against the approved `cost-model.md` "≤ 40". T106 records the gap, but the cost owner has not accepted it. Put the acceptance in the G4 decision.
- Proposal decision path (T079, T085, T086; analysis H5): in the started system the seam is unbound, so `decideSessionProposal` is never reached from the start path. Plan P10 says to report this as a gap. Add a sentence to T086 and T106 saying so, and state it in the pack.
- `tasks.md:20`: the stale-approval list omits `contracts/notes-workbooks-ports.md`, which T002 changes and `G3.yaml` hashes (analysis M2). Add it, so a G3 STALE result for that file is expected and not a stop.
- T019 and T017 assert content types 17 to 19 only. The spec says 17 to 20 (analysis L1). Add the type-20 transcript presence to T019.
- T035 has no empty-file case (analysis L3, spec edge "staged file is empty"). T036 should name both duplicate kinds: ambiguous across organisations, and two in one batch (L2).
- T104 should list sandbox credential retrieval through a managed identity (spec US8 scenario 13, sandbox half; L5).
- T032, T039 and T062 all edit `scripts/simulated-access-services.ts`, while Phase 7 is said to run beside Phase 5 (L7). Say they run one after another.
- T097 is likely to pass on its first run, since it is written after the screens. The task says how to handle that (record it, then show it failing against a revert), which is acceptable. The same applies to T095, by design.
- `plan.md:43` pilot counts differ from FR-052 (analysis M1). T019 follows the spec correctly, so the tasks are right. Fix the plan at its next re-approval.

## Checked and found sound
- Tests before code in each phase. Each requirement has a test task that precedes its build task. The traceability table covers all 55 FR, 5 NFR and 13 SC. `check_traceability` passes per the analysis; I did not re-run it.
- Tests assert behaviour (status and code, stored values, mock log contents, raw-store scans). Answer-key tests fail on a case count of 0. Each test task must show a first failing run, with a rule for tests that pass first time.
- Access rules have grant and refusal tests (T004, T037, T068, T078, T079). Unhappy paths (413, 409 codes, 404 same-body, fault modes) are covered. Both connectors have contract, five-fault, class-filter and request-id tests (T034, T056, T067, T088 to T090). Synthetic data only; the sandbox-only parts go to a person in T091 and T104.
- No task writes a human-owned file. Spectral lint, permission register entries and dependency-cruiser rules are handed off in T104. No Graph scope string is written (T089, T102). No connector goes live. No new dependency (ADR-F033-04).
- Held parts (FR-022, FR-023, AI part of FR-025, FR-055, SC-013) are a skipped suite (T082) and never counted as passing. This follows the manifest's no-auto-AI decision.
- Each task has ids, files and a test. The closing task runs all five checks plus residency and graph-scopes.
- `analysis.md` reports Critical 0 in one place. Its H1 to H5 are the same points as the two blocking findings and the first worth-fixing items above.

## Assumed defaults for the approver

| Default | Where | Effect |
|---|---|---|
| A-T1 `health()` stubs until T092 and T093 | `tasks.md:27` | Tests fail first against the stubs; no hidden success |
| A-T2 `writeListTable` stub refusing `unavailable` | `tasks.md:28` | Replaced by T072 |
| A-T3 every door answers 501 until built; T095 fails on any 501 | `tasks.md:29` | No door counted built early |
| Q5 option A (general and general-personal only) | `tasks.md:30` | Most restrictive; see worth-fixing item 1 |
