# Specification Analysis Report — F-028 Ask in Plain English and Copilot Assistant

**Needs input**: two HIGH findings for the G4 approver (H1 is a precondition the spec and plan set for G4).

Prepared 2026-12-06 by the analyze agent (role B07) under `prompts/analyze-report.md`. Read-only for `spec.md`, `plan.md` and `tasks.md`. Labels: **Observed** (checked in this checkout in this session), **Inferred** (reasoned from the text).

Critical Issues Count: 0

## Inputs checked

- `check_gate.py --feature 028 --gate G3`: **Observed** `GATE CHECK PASSED` (waiver WVR-001 in force).
- `check_traceability.py --feature 028 --stage tasks`: **Observed** `TRACEABILITY PASSED` (no requirement without a task, no task without an ID, no ID outside the spec).
- Hashes of `plan.md`, `data-model.md`, `threat-model.md` and the four contract files equal `G3.yaml` (**Observed**). `spec.md` equals the G2-approved hash `bd225cda44ea` (**Observed**).
- Every existing file that tasks say they modify exists, except one (M4) (**Observed** by listing).
- Every test ID in `test-strategy.md` is on a task, except the F-019 IDs it cites only for comparison (T-KEY-03, T-MOV-01, T-NOC-01, T-SBX-01, T-SCK-01) (**Observed**).
- 16 `MessageId`s in `data-model.md` §6; T014 builds 8 of them and T028 builds the other 8 (**Observed**).
- `.specify/extensions.yml` has no `before_analyze` or `after_analyze` hook (**Observed**).
- Not run: `.specify/scripts/bash/check-prerequisites.sh` (execution not permitted in this session; the feature folder was confirmed from `.specify/feature.json` and by listing).

## Findings

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| H1 | HIGH — **resolved (T001: due gate moved to G5 in `implementation-notes.md` and plan line 376; the spec row is re-approved by a person at G5)** | spec.md:465 (OI-02); plan.md:103, plan.md:376; tasks.md:49 (T001) | OI-02 asks the security lead to confirm DEC-F019-05 ("a cited source returned as not found as the user is an access failure") **before G4**, because F-028 reuses it. It is still open. No confirmation exists in `governance/decisions/`, `governance/approvals/` or F-019's records, and F-019's own hand-off now dates the confirmation to G5 (**Observed** `specs/019-…/sandbox-handoff.md:22`, `review/midbuild-decisions.md:23`). T001 only records the status. | The G4 approver records one of these in writing: (a) the security lead's confirmation of DEC-F019-05 (held by the product owner under WVR-001), or (b) a decision moving OI-02's due gate to G5, in line with F-019. Do not approve G4 while the spec and plan still say "before G4" and neither (a) nor (b) has been written. |
| H2 | HIGH — **resolved (T003 writes the T-CTRD-02 data-class guard that fails first; T004 passes it)** | tasks.md:50 (T002), tasks.md:61 (T004); test-strategy.md:22 (T-CTRD-02); plan.md:365 (DEC-F028-08); G3.yaml condition 1 | G3 condition 1 and DEC-F028-08 ask the first contract task to parse and validate **every new and changed** contract file, including the `x-data-class` rule. T-CTRD-02 also names "F-019's four changed files". T002 checks only the two new F-028 files. T004 says "every new property carries `x-data-class`", but no test checks the F-019 files after T004 changes them. T003 and T008 load three of them as a side effect. This narrows an approved control; it does not contradict the plan (**Inferred**). | Before implement, extend T002 (or T004's test line) to parse the four changed F-019 contract files after T004 and to check `x-data-class` on every new property in them. Otherwise, record the gap as a written G4 condition for the tech lead by G5. |
| M1 | MEDIUM | tasks.md:7, tasks.md:23; T020 (tasks.md:138); T022 (tasks.md:156) | Constitution P10 requires every test to be seen failing first. Otherwise it is reported as a P10 gap. Phase 5 builds the pane, so most of T020 (T-FENCE-01, -02, -03, -05, T-MSG-03) and much of T022 (identical replies in `host=teams`) will likely pass on their first run. Only T-FENCE-04 (surface list, probe `declined`) and the Teams-bar **Ask** control are sure to fail first. The tasks say every test is seen failing, but they do not say how these will be (**Inferred**). | For these sub-tests, tell the implementer to record them as regression guards and P10 gaps in "First failing run", for G5 to decide. Never record them as having failed first. Another option is a stated mutation (for example, a client-side leak) that shows each test can fail. |
| M2 | MEDIUM | spec.md:228 (FR-012), spec.md:73 (Story 2 sc. 5); plan.md:113, plan.md:363 (DEC-F028-06); T020 T-FENCE-03 (a) | FR-012 says a document source's link "opens it through the hub". The web app has no document page (**Observed** by the plan), so tasks test only that the document is listed or hidden. The plan records DEC-F028-06 as open and carried to F-024, so FR-012 is only partly met. | Record in the G4 decision that FR-012 is partly met, and that the link-opens part is carried to F-024 (DEC-F028-06). No task change. |
| M3 | MEDIUM | spec.md:231 (FR-015), spec.md:244 (FR-022); plan.md:364 (DEC-F028-07); T031 | FR-015 and FR-022 say the declined AI query entry "follows NFR-AI-13's seven-year audit rule". No merged feature enforces that rule. F-028 does not build it (DEC-F028-07, with F-036 as the proposed carrier). T031 records it as "not built and not claimed satisfied", as G3 condition 2 requires. | Repeat G3 condition 2 in the G4 decision. The product owner confirms or names the carrier at replanning. |
| M4 | MEDIUM — **resolved (T019: path corrected to `apps/web/src/features/shell/components/Shell.tsx`)** | tasks.md:124 (T019); plan.md:185 | T019 and the plan name `apps/web/src/features/shell/Shell.tsx`. That file does not exist. The shell is `apps/web/src/features/shell/components/Shell.tsx` (**Observed**). | Correct the path in T019 before implement, or tell the implementer to use the real path and note it in `implementation-notes.md`. |
| M5 | MEDIUM | tasks.md:49 (T001), tasks.md:80 (T007), tasks.md:138 (T020), tasks.md:225 (T031) | Trace-ID drift: tasks tag `FR-031`, `FR-033` and `FR-034` (these are F-019's requirements) and `NFR-030` and `NFR-034` (FS-era trace names) without a feature or source prefix. F-028's spec has only FR-001 to FR-028. The traceability script accepts them because the spec's text mentions "F-019 FR-031". A reader of the trace table may count them as F-028 requirements (**Observed** in the trace output). | Write them as `F019-FR-031` and so on (or the form the trace script accepts for cited features), or drop them. FR-026, FR-010 and FR-014 already carry the same intent. |
| L1 | LOW | tasks.md passim | ID format drift: tasks use `BRU-002`, `BRU-006`, `BRU-012`, `BI-002`, `BI-013`, `BI-016`… The spec uses `BRU-02`, `BRU-06`, `BI-02`, `BI-13`… | Use the spec's form the next time tasks.md is revised. |
| L2 | LOW | tasks.md:142 (T021) | T021 says any leak fix "goes to the route, never to a client-side filter". Yet its file list names `ReplyView.tsx` and no route file. | Name `services/bff/src/assistant/ask-route.ts` (or "the route file the leak is in") as a possible file. Drop `ReplyView.tsx` unless a rendering fix is meant. |
| L3 | LOW | test-strategy.md:36 (T-PANE-05), :43 (T-MEM-01); tasks.md:116, :117 | T-PANE-05 is "Component + Browser" in the strategy, but tasks build only the component part (T014). T-MEM-01's check that "the BFF and mock logs hold no question text" is not written into T015. | Add the browser part of T-PANE-05 and the log check of T-MEM-01 to T015's text. |
| L4 | LOW | spec.md:204, :202, :148 | Three spec behaviours have no Ask-pane test. (a) AI is switched off while a reply is in flight, and that reply is still shown (F-019 P-03). This is tested at the service by F-019. (b) The same record cited twice is listed once. This is F-019's list, which the pane renders. (c) Story 6 sc. 1 says "when a user **opens** the pane" with AI off; T027 checks only at ask. | Optional: add (c) to T027. Note (a) and (b) as covered by F-019. |
| L5 | LOW | spec.md:112, :236 (FR-017 "same tone"); spec.md:191, :270 (FR-028 "about a Year 8 level") | These two terms have no measurable check. T-WORDS-01 is a proxy (≤ 20 words a sentence, a jargon list) plus the product owner's review at G5. "Same tone" has no test; T-CONF-04 checks only the name and icon. | Accept as a person's review at G5. Name it in the G5 pack. |
| L6 | LOW | spec.md:222, :274, :300 (FR-009, NFR-001, SC-008); spec.md:270, :275 (FR-028, NFR-002) | Duplication: the 90% within 30 seconds target is stated three times, and WCAG AA twice. The wording is the same, so there is no conflict. | None needed. Consolidate at the next spec edit. |
| L7 | LOW | plan.md:190–191; spec.md:309 | The plan's source tree leaves out files T009 and T011 edit: `mocks/assistant/server.ts`, `SPEC.md`, and F-019's mock and connector specifications. All are covered by CR-F028-02 and CR-F028-03. The spec's "Assumptions" line lists P-01 to P-03 but leaves out P-04. | None for G4. |

## Coverage summary

| Requirement | Has task? | Task IDs (build; test) | Notes |
|---|---|---|---|
| FR-001 | Yes | T018, T019, T023; T015, T022 | |
| FR-002 | Yes | T013, T016–T018; T012, T015 | |
| FR-003 | Yes | T016; T002, T015 | |
| FR-004 | Yes | T018; T014, T015 | |
| FR-005 | Yes | T016, T018; T014, T015 | |
| FR-006 | Yes | T016, T028; T014, T020, T027 | |
| FR-007 | Yes | T018; T015 | |
| FR-008 | Yes | T016, T017, T019; T014, T015 | L3 |
| FR-009 | Yes | T017, T018, T028; T015, T027 | |
| FR-010 | Yes | T021; T020 | M1 |
| FR-011 | Yes | T021; T020 | M1 |
| FR-012 | Partial | T021; T020 | M2 (link opening carried to F-024) |
| FR-013 | Yes | T006, T021; T005, T020 | |
| FR-014 | Yes | T021; T020 | |
| FR-015 | Yes | T004, T009, T011; T003, T008, T010 | M3 (seven-year rule not built) |
| FR-016 | Yes | T006, T026; T005, T008 | Sandbox evidence by a person (T-HAND-06) |
| FR-017 | Yes | T016, T019, T023, T025; T022, T024 | L5 |
| FR-018 | Yes | T025; T002, T024 | |
| FR-019 | Yes | T025; T024 | |
| FR-020 | Yes | T025; T024 | |
| FR-021 | Yes | T025; T024, T032 | |
| FR-022 | Yes | T011, T025; T010, T024 | M3 |
| FR-023 | Yes | T026; T032 | |
| FR-024 | Yes | T004, T006; T003, T005 | |
| FR-025 | Yes | T004, T006; T003, T005 | |
| FR-026 | Yes | T006, T007; T005, T007 | |
| FR-027 | Yes (record only) | T031 | Nothing built, by design; the spec names no test |
| FR-028 | Yes | T030; T029 | L5 |
| NFR-001 | Yes | T028; T027 | |
| NFR-002 | Yes | T030; T029 | |
| NFR-003 | Yes | T025; T024, T032 | |
| NFR-004 | Yes | T028; T027 | |
| SC-001 to SC-013 | Yes | tasks.md:273 | Each SC has at least one test task |

Requirements without a task: none. Tasks without a mapped requirement: none (T001 to T036 all carry IDs).

## Constitution alignment

No MUST principle is violated by the spec, plan or tasks. The following are named conditions, not breaches:

- **P5** (contracts before implementation): the lint was not run (Spectral is not installed). T002 parses the new files, and H2 widens it to the changed files.
- **P10** (test first): M1 covers sub-tests that are likely to pass on their first run.
- **P7, P8, P9, P12, P14**: these hold only in simulated mode, or wait for a person (plan Constitution Check). Unchanged by tasks.

## Unmapped tasks

None.

## Metrics

- Total requirements: 32 (FR-001 to FR-028 and NFR-001 to NFR-004), plus 13 success criteria
- Total tasks: 36 (G3 limit 40)
- Coverage: 100% (32 of 32 with at least one task; FR-012 partly met, M2)
- Ambiguity count: 2 (L5)
- Duplication count: 2 (L6)
- Critical issues count: 0
- Findings: 0 CRITICAL, 2 HIGH, 5 MEDIUM, 7 LOW

## Update after tasks feedback 1 (6 Dec 2026)

`tasks.md` was revised in place (36 tasks, still within 40). Critical issues count stays **0**. Status of findings: H1 — OI-02's due gate moves to G5 (decided; T001 records it in spec OI-02 and plan lines 103 and 376; DEC-F019-05 stays in force). H2 — a T-CTRD-02 data-class guard on F-019's four changed files is added to T003 (fails first on a planted untagged property) and checked by T004. M1 — regression guards recorded with one named mutation each (header, T020, T022). M2, M3 — carried in T031 and the G4 record as partly met (FR-012, FR-015, FR-022). M4 — path corrected in T019 and plan line 185. M5 — F-019 ids prefixed `F019-`; `NFR-030` and `NFR-034` dropped. L2 — T021 names `ask-route.ts`. L3 — T015 gains the T-PANE-05 browser part and the T-MEM-01 log check. L4 (c) — T027 tests the AI-off message on opening the pane. Open for the G4 record: L1, L5, L6, L7 (no task change).

## Next actions

- No CRITICAL issue, so `/speckit-implement` is not blocked by this analysis. G4 is still a person's decision.
- H1, H2, M4: resolved in `tasks.md` (T001, T003/T004, T019). Nothing left for the G4 approver on these.
- M1: add a line on recording P10 gaps for regression-type sub-tests, in `tasks.md` or as a G4 condition.
- M2, M3: repeat them in the G4 record as carried items (F-024; F-036 or another carrier).
- M5, L1 to L7: optional clean-up at the next revision of `tasks.md`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `specs/028-ask-in-plain-english/plan.md` | G3-approved | `ab6ec0a6e65d` |
| `specs/028-ask-in-plain-english/tasks.md` | tasks stage | `8ca36b5b4d19` |
| `specs/028-ask-in-plain-english/test-strategy.md` | G3 stage | `743152a58185` |
| `specs/028-ask-in-plain-english/data-model.md` | G3-approved | `f40449aded7c` |
| `specs/028-ask-in-plain-english/traceability.md` | tasks stage | `a5bc1c5a74d5` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/approvals/028-ask-in-plain-english/G3.yaml` | 2026-12-06 | `3bf1a31e156f` |
| `specs/019-assistant-connector-and-ai/spec.md` (FR-031, FR-033, FR-034 observed) | merged F-019 | `8ab43460ad0d` |
| `prompts/analyze-report.md` | Unversioned | not hashed |
