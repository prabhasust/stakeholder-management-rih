Ready for review

# G4 pack — F-048 Local Data Pack at Full Size and Name Screening — task list

## 1. What you are approving

SHA-256 of the file as it is now (**Observed**: `shasum -a 256`, this session, after the last edit).

| File | SHA-256 |
|---|---|
| `specs/048-local-data-pack-at/tasks.md` | `3ef2b2072780a0312d888216ebc344194e4610ce93ceba2e25e0298617d4d27c` |

This is the hash after tasks feedback 1 (`specs/048-local-data-pack-at/review/tasks-feedback-1.md`). The earlier hash `b47a3e040514` is no longer the file.

G3 was valid at the start of this step (**Observed**: `check_gate.py --feature 048 --gate G3` printed `GATE CHECK PASSED`, with the WVR-001 single-approver notice). Inputs: the G3-approved plan, data model, research, contracts and test strategy listed in the tasks file's Sources table.

## 2. Summary in five lines

- 84 tasks in seven phases: Setup (T001 to T003), Foundational (T004 to T010), US3 screening (T011 to T028), US1 full-size pack (T029 to T055), US2 reconciliation (T056 to T064), US4 supplied list (T065 to T072), Polish and closing (T073 to T084).
- Every test task comes before the task that implements it, and each says what a caller observes (a count, an exit code, a refusal code, a file's content, the absence of a name).
- US3 is built before US1, because the cast (T028) is the screening applied to 52 people and the interactions need that cast. The phases follow dependency, not priority; all of US1 to US3 are Priority 1.
- No task writes a human-owned file. OPEN-02 (WVR-002 text) gates every static-content task through T001; OPEN-01 (glossary) is a hand-off in T080.
- MVP is Phases 1 to 4. The feature is not complete without US2, because without the reconciliation a drifted pack still passes its own tests.

## 3. Trace coverage

- **Observed**: `check_traceability.py --feature 048 --stage tasks` ended `TRACEABILITY PASSED`: no requirement without a task, no task without a trace ID, no task ID absent from the spec. It covers FR-001 to FR-020, NFR-001, NFR-002 and the baseline IDs the spec cites (SYN-, SIM-, NFR-AI, NFR-INT, NFR-SEC).
- **Inferred**: the Coverage table in `tasks.md` maps each FR and NFR to implementation and test tasks, and the test-strategy cases TS-01 to TS-24 and NV-01 to NV-03 to test tasks.
- **Not run**: the five repository checks and the residency and Graph-scope checks. The tasks stage writes no code.
- **Not run**: `.specify/scripts/bash/setup-tasks.sh`, which needed approval in this session. The feature folder and the templates were read directly instead.
- **Observed** (this session): `check_traceability.py --feature 048 --stage tasks` ended `TRACEABILITY PASSED` on the new `tasks.md`.
- **Inferred**: `analysis.md` was regenerated for the new hash (copy: `governance/packs/048-local-data-pack-at/analysis-report.md`, SHA-256 `0e0682c3e150`). **Critical Issues Count: 0**. Coverage is 100% (29 of 29). No finding is open. The analysis was rewritten by the author from the reviewer's decisions and the edited file, not by a new `/speckit-analyze` run.
- **Not run**: a new independent review of the task list; the G3 gate check in this step.

### What changed after tasks feedback 1

| Feedback item | Change in `tasks.md` |
|---|---|
| 1 (T058) | Forbids only numeric literals that are a target in the required-values table; exit codes 0, 1, 2 allowed |
| 2 (T005) | T070 adds `readToday` in `office-holder-list.ts`, the one function that reads the clock, for the list-date checks only, never written to an output; no argument added. T005 scans for the clock outside it |
| 3 (T062) | Adds the data-model §1.4 integrity rules to the reconciliation's checks |
| 4 (T046) | T046 needs T045 |
| 5 (F-004) | Dependencies and T080 say the F-004 seed tasks need this feature merged first |
| 6 (T078) | T078 records DEC-18 (365 days) as decided in `plan.md` and `contracts/generator-cli.md`; those two files are updated at implement and re-approved at G5 (see §6) |
| T073, T074 | Kept |
| Base branch | T001 stays as a confirmation; Dependencies says a person already merged. **Observed**: WVR-002 on this branch names F-048 |
| Other "Worth fixing" | T010 order: no change needed. `spec.md` "Draft" and "G2: not approved" wording: **Reviewer note**, not changed, because a spec edit makes G2 stale; the approval records are the authority |

Approve G4 on the hash in §1.

## 4. Author self-check (`prompts/author-self-check.md`, Tasks and analyze)

| Item | Result |
|---|---|
| Tests come first | **Inferred**: each requirement's test task is numbered before its implementation task. One exception to note: T010 (shared types) precedes the contract tests T033, T034; it is checked by `npm run type-check` and those tests |
| Tests assert behaviour | **Inferred**: no test task says "exists" or "field present"; each names the response, refusal code, count or file content |
| No task writes a human-owned file | **Inferred**: files named are under `data/synthetic/`, `tests/`, `scripts/`, `package.json`, `docs/architecture/` and `specs/048-local-data-pack-at/`. T001, T002, T076 and T080 only read `governance/` or run its scripts |
| Each task names requirement ids, files and its test | **Observed** for ids (traceability); files and `Test: T###` read by the author |
| Commands and numbers right | Scripts use `048`; the parallel section and the coverage table use the task numbers of this list |
| Analysis report consistent | Not applicable at this stage; `/speckit.analyze` writes it |

## 5. Alignment review

- **What exists:** F-001 skeleton, F-002 mock framework, F-003 starter pack (3 people, 18 items, a screening stub that refuses to run).
- **What this feature adds:** the SDS §9.1 Local pack (10 organisations, 40 government people, 12 Evoenergy accounts, 150 interactions, every §9.6 plant), working name screening against an invented test list, a reconciliation that reads one table, and a supplied-list path that keeps real names out of every output.
- **Drift from intent:** none found. The feature builds no user surface, so the "same access rule" and "role on the link" principles are carried as data (access plants hold `permittedViewers`; roles sit on links, T046). Two known gaps stay with F-036 and are recorded in T080: the F-002 loader does not refuse a different `packVersion` (DEC-06), and the persona filter cannot read `permittedViewers` (DEC-07). Until then the access plants are early warning only.
- **Readable code and landscape:** no new package or runtime (T010 to T084 add none); each new module has one job; T083 writes the "How to read this change" note.
- **Differentiator idea (brief):** the pack's name-screen report and reconciliation output are already evidence a showcase reviewer can read. Surfacing a one-page "data provenance and screening status" panel in the later integration console would let a client see, in one place, that the demo data is invented, which list it was screened against and that it is not cleared. It needs no new data.

## 6. Decisions and open items for you

| ID | Item | Agent recommendation | Owner |
|---|---|---|---|
| OPEN-02 | Done. **Observed**: WVR-002 on `sdd/F-048` now names F-048 (the base branch was merged). T001 only confirms it | None | - |
| OPEN-01 | Add the DEC-11 terms to `governance/harness/glossary.yaml` | Before G5 | You |
| DEC-18 | Decided at G3: the default list age is 365 days. The plan and `generator-cli.md` still say open or proposed until T078 changes them | T078 records it; re-approve those two files at G5 (G3 will show STALE for them, as AGENTS.md allows for files a task told the implementer to update) | You |
| A-PL-01, A-PL-02 | Not named in the G3 notes (calendar anchor 2026-12-01; pipelines GitHub Actions or Azure Pipelines) | Accept both | Product owner, tech lead |
| I1, U1 (analysis) | Fixed in this round (T058, T005, T070) | Review the new wording | You (tech lead) |
| Phase order | US3 before US1 (dependency) | Accept | You |

Everything else in G3 stands. Nothing is marked satisfied that depends on a person's action.

## 7. Agent self-check

- **Followed:** A1, A4 and A6, and the tasks items of `prompts/author-self-check.md`.
- **No human-owned file edited.** This step wrote `specs/048-local-data-pack-at/tasks.md` and this pack only. No agent context file was updated.
- **Analyze step:** wrote only `specs/048-local-data-pack-at/analysis.md`, `governance/packs/048-local-data-pack-at/analysis-report.md` and this pack. `spec.md`, `plan.md` and `tasks.md` were read, not changed. The `check-prerequisites.sh` script could not run (not executable here), so the feature folder was read directly.
- **Stop events:** none.
- **INJECTION-SUSPECT:** none.

## 8. Recommendation

**Agent's recommendation, not a decision:** every point of tasks feedback 1 is applied, the analysis has no critical or open finding, and traceability passes. Approve G4 on the hash in §1.

Waiting for human decision on G4.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/048-local-data-pack-at/plan.md` | G3 | `b6d74cde11a7` |
| `specs/048-local-data-pack-at/data-model.md` | G3 | `c1361599b77e` |
| `specs/048-local-data-pack-at/test-strategy.md` | G3 | `6cd4773b3817` |
| `specs/048-local-data-pack-at/tasks.md` | Tasks feedback 1 | `3ef2b2072780` |
| `governance/approvals/048-local-data-pack-at/G3.yaml` | G3 | `b102ce0f20da` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
| `specs/048-local-data-pack-at/analysis.md` | Tasks feedback 1 | `0e0682c3e150` |
| `specs/048-local-data-pack-at/contracts/generator-cli.md` | G3 | `ec05dca1df03` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | Base branch merged | `91a1c1d7b4cf` |
