Needs input

# G4 pack — 028-ask-in-plain-english — prepared by agent for human review

Addressed to the tech lead (the G4 approver; held by the product owner under WVR-001). Prepared 2026-12-06 by the analyze agent (role B07). The approver is a named person, not an agent, and not the author of the tasks.

## 0. Analysis result

Critical Issues Count: 0

Full report: `specs/028-ask-in-plain-english/analysis.md`. Summary: `analysis-report.md` in this folder. The pack says **Needs input** because H1 is a precondition that the spec and plan set for G4 itself.

| ID | Severity | What a person decides or does |
|---|---|---|
| H1 | HIGH | OI-02 (security lead confirms DEC-F019-05, "not found as the user = access failure") is due **before G4** and is still open (**Observed**: there is no record; F-019's hand-off now dates it G5). In the G4 record, either confirm it or move it to G5 in writing. |
| H2 | HIGH | Extend T002 or T004 so the four changed F-019 contract files are parsed and their new properties are checked for `x-data-class` (G3 condition 1, DEC-F028-08, T-CTRD-02). Otherwise, make it a written G4 condition for the tech lead by G5. |
| M1 | MEDIUM | Regression-type sub-tests in T020 and T022 will likely pass on their first run. They must be recorded as P10 gaps (or shown to fail by a stated mutation), never as having failed first. Add this to `tasks.md` or as a G4 condition. |
| M2 | MEDIUM | FR-012 is partly met: the link opening a document is carried to F-024 (DEC-F028-06). Record this in the G4 decision. |
| M3 | MEDIUM | The seven-year rule for AI query entries is not built (DEC-F028-07). Repeat G3 condition 2. |
| M4 | MEDIUM | T019 path: the real file is `apps/web/src/features/shell/components/Shell.tsx`. Fix it in `tasks.md` or tell the implementer. |
| M5 | MEDIUM | Tasks tag F-019's FR-031, FR-033 and FR-034, and the FS-era NFR-030 and NFR-034, with no prefix. Optional clean-up. |
| L1–L7 | LOW | Optional. See the report. |

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/028-ask-in-plain-english/tasks.md` | `8ca36b5b4d19468f05a19c5a588099d3503b90c0b7f9763ed7d659b8c7c88145` |
| `specs/028-ask-in-plain-english/traceability.md` | `a5bc1c5a74d5db64f42d6cacfd5aca872071888d510693b228ad29ed69cf8be8` |
| `specs/028-ask-in-plain-english/analysis.md` | `84668a0dbc5478cbccc7b13265e2e8f61190446873e00f248691ada4bdd4f411` |

**Confirmed by hash** (**Observed** with `shasum -a 256` in this step). These are the plan-stage files the tasks build from. Each equals `G3.yaml` where it is listed there.

| File | SHA-256 (12) |
|---|---|
| `spec.md` (G2-approved) | `bd225cda44ea` |
| `plan.md` | `ab6ec0a6e65d` (= G3.yaml) |
| `data-model.md` | `f40449aded7c` (= G3.yaml) |
| `threat-model.md` | `2893f33431ff` (= G3.yaml) |
| `contracts/ask-pane-bff.openapi.yaml`, `ask-pane-ui.md`, `assistant-configuration.schema.json`, `declined-and-seed-changes.md` | `8f4b4be7bd1e`, `0f419be1c091`, `f30e961f8800`, `b95a56437d88` (all = G3.yaml) |
| `test-strategy.md` | `743152a58185` |
| `architecture/change-requests.md` | `16a0d6329be3` |
| `architecture/ADR-F028-01` to `ADR-F028-04` | `55e36ceadde0`, `ae9cb1994b6b`, `a1245bf08fb4`, `bfff197b1cd3` |
| `connector-and-mock-changes.md` | `03f2cd767a45` |
| `nfr-verification-plan.md` | `4f2fc4425314` |
| `docs/architecture/architecture.md` | `5db4407ca808` |

## 2. Summary in five lines

1. There are 36 tasks in 11 phases (G3 limit 40). Setup is T001–T002. The contract deltas are T003–T004. Then come US7 pack (T005–T007), US3 declined (T008–T011), US1 pane (T012–T019, MVP), US2 access (T020–T021), US4 Teams (T022–T023), US5 configuration and hand-off (T024–T026), US6 messages and speed (T027–T028), US8 accessibility (T029–T030), and closing (T031–T036).
2. In every phase, the failing tests come before the code. T002 parses the new contracts first, and T003 fails against F-019's 1.1.0 files before T004 changes them.
3. No task edits `spec.md` or a human-owned file. The hand-offs to a person (the `.dependency-cruiser.cjs` rule, Spectral, gitleaks, the F-051 note, and acceptance of the CR edits by the F-010 and F-019 code owners) are in `implementation-notes.md`.
4. The run stops at the Phase 5 checkpoint for the coordinator's mid-build look. F-028 is simulated only.
5. The analysis found 0 critical issues, 2 high and 5 medium. H1 needs the approver's written decision on OI-02. H2 and M4 are one-line task fixes.

## 3. Trace coverage

- FR-001 to FR-028 and NFR-001 to NFR-004: each has a task and a test task. FR-027 is a record-only task (nothing is built, by design). FR-012 is partly met (M2).
- SC-001 to SC-013: each is mapped to a test task (`tasks.md` "Success criteria").
- Every F-028 test ID in `test-strategy.md` is on a task (**Observed**). L3 lists two sub-parts that are not yet written into T015.
- `check_traceability.py --feature 028 --stage tasks`: **Observed** PASSED. IDs missing: none. Prefix drift: M5.

## 4. Review results

- Analyze: 0 CRITICAL, 2 HIGH, 5 MEDIUM, 7 LOW.
- No independent tasks review (E05) is in `reviews/` for this stage yet. A builder does not arrange its own review, so the coordinator decides whether to ask for one.
- Earlier reviews carried in: E02/E03, E04, E07, E09, E12 and E14 before G3, all applied (plan "Decisions and waivers").

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| H1: OI-02 / DEC-F019-05 confirmation or a written re-date | Security lead (product owner under WVR-001) | G4 |
| H2: parse and `x-data-class` check of the four changed F-019 contracts | Tech lead | Before implement, or G5 as a condition |
| Spectral lint of the new and changed contracts (DEC-F028-08) | Tech lead | G5 |
| DEC-F028-06: document link opening (FR-012) | Product owner | F-024 |
| DEC-F028-07: seven-year retention carrier | Security lead; product owner | Replanning; G7 at the latest |
| DEC-F028-09, DEC-F028-13: vendor facts, transcript reader scope | Architect; compliance owner | Before the first sandbox run |
| OI-01 / P-04: NFR-DAT-10 against D7; F-051 carrier | Product owner with architect | G02 report before G5 |
| OI-03: sandbox blocked on F-019's open items | Product owner; security lead; cost owner | Before any sandbox run |

## 6. Changes since last approval

Not a re-approval. `tasks.md`, `traceability.md` and `analysis.md` are new. No G3-approved file changed (hashes in §1).

## 7. Agent self-check

- Rules followed: A1, A4, A6. Read-only for `spec.md`, `plan.md` and `tasks.md`. Wrote only `specs/028-ask-in-plain-english/analysis.md` (as `prompts/analyze-report.md` asks), and `analysis-report.md` and this pack in this folder.
- Checks run: `check_gate.py --gate G3` **Observed** PASSED. `check_traceability.py --stage tasks` **Observed** PASSED. Hashes **Observed**. The existence of every file the tasks treat as existing **Observed** (one missing, M4). Test IDs in the strategy against tasks **Observed**.
- Not run: `.specify/scripts/bash/check-prerequisites.sh` (execution not permitted in this session; the feature folder was confirmed from `.specify/feature.json`). Build, test, lint, type check, scan, residency and graph scopes were not run (no code at this stage).
- `.specify/extensions.yml`: no `before_analyze` or `after_analyze` hook.
- Stop events: none. Injection suspects: none in the artifacts. A tool-server notice arrived in this session (a travel-booking gateway's instructions). It is unrelated to this task and was ignored.

## 8. Recommendation (the agent's, not a decision)

Approve G4 **only after** H1 is settled in writing (OI-02 confirmed, or moved to G5 to match F-019). Then add these conditions: (1) H2, which widens T002 to the four changed F-019 contract files, or records the gap for the tech lead by G5; (2) M1, which records regression-type first runs as P10 gaps; (3) M4, which fixes the `Shell.tsx` path; (4) M2 and M3 repeated as carried items; (5) the implementer stops at the Phase 5 checkpoint (already in `tasks.md`).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/028-ask-in-plain-english/tasks.md` | tasks stage | `8ca36b5b4d19` |
| `specs/028-ask-in-plain-english/analysis.md` | run 1 | `84668a0dbc54` |
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `specs/028-ask-in-plain-english/plan.md` | G3-approved | `ab6ec0a6e65d` |
| `governance/approvals/028-ask-in-plain-english/G3.yaml` | 2026-12-06 | `3bf1a31e156f` |
| `specs/019-assistant-connector-and-ai/spec.md` | merged F-019 | `8ab43460ad0d` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not hashed |
| `prompts/analyze-report.md` | Unversioned | not hashed |
