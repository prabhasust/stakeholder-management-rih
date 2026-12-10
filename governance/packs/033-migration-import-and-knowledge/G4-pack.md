Needs input

# G4 pack — 033-migration-import-and-knowledge — prepared by agent for human review

Addressed to the tech lead (the G4 approver; held by the product owner under WVR-001). Prepared 2026-12-10 by the analyze agent (role B07). The approver is a named person, not an agent, and not the author of the tasks. H1 to H4 concern security controls, data handling and cost, which DLG-001 does **not** delegate, so the coordinator agent cannot settle them alone.

## 0. Analysis result

Critical Issues Count: 0

| ID | Severity | What a person decides or does |
|---|---|---|
| H1 | HIGH | G3's note says "the build waits for F-020", and `features.yml` still lists `depends_on: [F-014, F-016]`. The tasks build now, with the AI part held behind the `ProposalSource` seam. Decide which applies, in writing. |
| H2 | HIGH | CR-F033-01 to 07 and ADR-F033-01 to 07 are still **Proposed** and are not hashed in `G3.yaml`. CR-F033-02 (access conditions) and CR-F033-05 (body limits) change security controls. The security lead and the product owner record acceptance, or a G4 condition blocks the CR tasks until they do. |
| H3 | HIGH | Q5 (what an export may carry) is recorded as "final A" only in the coordinator's text. The spec says it is not delegated. Give the person's decision record, or keep it as "interim A". |
| H4 | HIGH | 107 tasks against the approved cost model's "≤ 40". The cost owner accepts this in writing or asks for a re-estimate. |
| H5 | HIGH | The proposal-decision path (T079, T086; FR-024, FR-029) works only with a test-only proposal source. Add a condition: report it as a P10 start-path gap until F-020 is bound. |
| M1–M4 | MEDIUM | Plan Scale/Scope counts (M1); the stale list leaves out the ports contract that T002 edits (M2); T063 edits F-018's contract under CR-F033-03 (M3); "near real time" in NFR-003 (M4). |
| L1–L8 | LOW | Optional. See the report. |

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/033-migration-import-and-knowledge/tasks.md` | `fe6ad5a3ee862f953cb2c0217cba7673b2e92b666553243dc863ca745b9a1f06` |
| `specs/033-migration-import-and-knowledge/analysis.md` | `0f20fb1fb6617874915fb4da305cf311d5a63d59e1a80fb441dc067c2ed4c724` |

**Confirmed by hash** (**Observed** with `sha256sum` in this step):

| File | SHA-256 (12) |
|---|---|
| `spec.md` (G2-approved) | `92cc668ae574` |
| `plan.md` | `03a5fb34c638` (= G3.yaml) |
| `data-model.md` | `cf073fa3f123` (= G3.yaml) |
| `research.md` | `3b7a1714d3de` (= G3.yaml) |
| `threat-model.md` | `347d95bc6202` (= G3.yaml) |
| `quickstart.md` | `1530a1ad6041` (= G3.yaml) |
| `cost-model.md` | `df2933b08de0` (= G3.yaml) |
| `contracts/notes-workbooks-ports.md`, `migration-bff.openapi.yaml`, `migration-screens-ui.md` | `927e56389552`, `3049fccc4184`, `483290dc2c9c` (all = G3.yaml) |
| `test-strategy.md` | `5f8e5640db99` |

## 2. Summary in five lines

1. There are 107 tasks in 11 phases: setup and G3 carry-ins (T001–T003), foundations and four change requests (T004–T015), pack, answer key and seeds at 2.18.0 (T016–T025), the two mocks (T026–T032), US1 stage and check (MVP, T033–T042), US2 load, reconcile and sign-off (T043–T055), US3 OneNote (T056–T066), US4 export and refresh (T067–T077), US5 sessions with AI held (T078–T087), US8 connector rules (T088–T094), and closing (T095–T107).
2. The failing tests come before the code in every phase. T001 parses the contracts before anything else, and the answer key is written before the items it describes.
3. The AI parts (FR-022, FR-023, the AI part of FR-025, FR-055, SC-013; TS-40) are held under DEC-F033-01 as a skipped suite. Issue and state-of-play proposals answer `not_available_yet` until F-022.
4. No task edits `spec.md` or a human-owned file. T002 edits G3 plan documents, as G3 asked, so G3 will go STALE for them. The hand-offs to a person are in T104.
5. Simulated mode only. The coordinator review point is after T032.

## 3. Trace coverage

- 73 requirements (FR-001–055, NFR-001–005, SC-001–013): every one has a task. FR-022, FR-023, FR-055 and SC-013 have only the held test T082.
- TS-01 to TS-41 are all on tasks (**Observed**).
- `check_traceability.py --feature 033 --stage tasks`: **Observed** PASSED. Nothing is missing and there are no unknown ids.

## 4. Review results

- Analyze: 0 CRITICAL, 5 HIGH, 4 MEDIUM, 8 LOW.
- No independent tasks review (E05) is in `reviews/` for this stage. A builder does not arrange its own review, so the coordinator decides whether to ask for one.

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| H1: build now with the AI part held, or wait for F-020; `depends_on` update (OI-02) | Product owner | G4 |
| H2: acceptance of CR-F033-01 to 07 and ADR-F033-01 to 07 | Security lead; product owner; architect | G4, or before T009 |
| H3: Q5 decision record (OI-05) | Product owner with catalogue and compliance owners | G4 |
| H4: task count against the cost model | Cost owner (product owner) | G4 |
| OI-01 permission register entries `Notes.Read`, `Files.ReadWrite` | Security lead | Before any sandbox run |
| OI-03 SYS-005 and SYS-022 residency | Architect | Before any sandbox run |
| OI-04 no `restricted` class for SYS-005 or SYS-022 (interim: owner-only pages, own drive only) | Compliance owner | Listed for G3 in `checklists/open-items.md`; no closing record found |
| OI-06 who closes a session whose participant has left (interim: the session cannot close; a steward reassigns) | Product owner | Listed for G3 in `checklists/open-items.md`; no closing record found |

## 6. Changes since last approval

This is not a re-approval. `tasks.md` and `analysis.md` are new. No G3-approved file has changed (hashes in §1).

## 7. Agent self-check

- Rules followed: A1, A4, A6. Read-only for `spec.md`, `plan.md` and `tasks.md`. Wrote only `specs/033-migration-import-and-knowledge/analysis.md` (as `prompts/analyze-report.md` asks), and `analysis-report.md` and this pack.
- Checks run: `check_gate.py --gate G3` **Observed** PASSED. `check_traceability.py --stage tasks` **Observed** PASSED. Hashes **Observed**. TS ids against tasks **Observed**. `features.yml` F-033 `depends_on` **Observed**. The absence of `specs/020-*`, `022-*` and `027-*` **Observed**. DLG-001 `not_delegated` **Observed**.
- Not run: `.specify/scripts/bash/check-prerequisites.sh` (refused by the permission settings; the feature folder was taken from the branch and `.specify/feature.json`). Build, test, lint, type check, scan, residency and graph scopes were not run (no code at this stage).
- Stop events: none. Injection suspects: none found in the artifacts.

## 8. Recommendation (the agent's, not a decision)

Approve G4 **only after** a person settles H1 to H4 in writing, since DLG-001 does not delegate them. Then add these conditions: (1) H5, the proposal-decision path is reported as a P10 gap until F-020 is bound; (2) M2 and M3, confirm that T002's ports sentence and T063's F-018 contract change are allowed under the accepted CRs; (3) M1 and L1, correct at the next plan re-approval (G5); (4) the implementer stops at the T032 coordinator review point (already in `tasks.md`).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/tasks.md` | tasks stage | `fe6ad5a3ee86` |
| `specs/033-migration-import-and-knowledge/analysis.md` | run 1 | `0f20fb1fb661` |
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved | `92cc668ae574` |
| `specs/033-migration-import-and-knowledge/plan.md` | G3-approved | `03a5fb34c638` |
| `governance/approvals/033-migration-import-and-knowledge/G3.yaml` | 2026-12-10 | `afb600087655` |
| `governance/decisions/agent-delegation.yaml` | DLG-001 | not hashed |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not hashed |
| `prompts/analyze-report.md` | Unversioned | not hashed |
