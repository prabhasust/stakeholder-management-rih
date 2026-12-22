Needs input

# G4 pack — F-030 One-click Briefing Pack — prepared by agent for human review

Prepared 2026-12-15 by the analyze agent (role B07). Under waiver WVR-001 one person holds the reviewing roles.

**Why "Needs input"**: the analysis found no CRITICAL finding, so G4 is not blocked. Four HIGH findings each need a person's decision or acknowledgement. Three of them are decisions that G3 left open (DEC-F030-03, DEC-F030-19), and one is a P10 test-first gap in T034.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/030-one-click-briefing-pack/tasks.md` (**untracked in git**; commit before approval) | `43b6b5659ed7cd4527441586a2347386da22ff070cddf645ecebe36c219e5fea` |
| `specs/030-one-click-briefing-pack/analysis.md` (the analysis report; copy at `governance/packs/030-one-click-briefing-pack/analysis-report.md`) | `9e7242874704b7773ae89e7718a7c4a343ab3fbc2c25b4a7f6320424376a9c6a` |
| `specs/030-one-click-briefing-pack/spec.md` (unchanged since G2) | `9d5442aed7e6031eb4c1f0c214eea2388e678a8eda63c1bcabbbba8c807554b2` |
| `specs/030-one-click-briefing-pack/plan.md` (unchanged since G3) | `e858b97346d1a93af3af7233ade25681301c818244a586ed7e130d3dabcd9f7e` |

## 2. Summary in five lines

- `tasks.md` holds 40 tasks in 12 phases, tests first, within the DEC-F030-15 cap of 40.
- Following the G3 coordinator ruling, T018–T020 (AI lines, RS-28a and the AI Suggestion log) are **BLOCKED by DEC-F030-03**. Until a person lifts the block, a pack has no AI lines.
- An interim gate (**Proposal**, T013 and T-GATE-01) sends nothing to the assistant and shows notice `ai-unavailable`.
- Pack caps are built as an interim (DEC-F030-19 open), and every cut is said in words. `BRF-LONG-01` expects the cut result.
- With nothing blocked removed, the MVP is a records-only pack that can be marked Reviewed and exported to Word and PDF, on the pages of design system §12.2.

## 3. Trace coverage

- **Observed**: `check_traceability.py --feature 030 --stage tasks` printed `TRACEABILITY PASSED`, with no requirement without a task, no task without trace IDs, and no task ID missing from the spec.
- 56 requirements (FR-001–037, NFR-001–004, SC-001–015), all with at least one task.
- **Not met while the block holds**: FR-010, FR-012, the AI part of FR-016 and FR-024, the assistant-down and log-rule causes of FR-037, Story 3 scenarios 2–6, Story 4 scenarios 5, 7 and 12, and the AI parts of SC-002, SC-003, SC-006 and SC-007.
- **Not met, decided known gap**: Story 5 scenario 6(b), Engager export (DEC-F030-04).
- **Interim against the spec**: the edge case "A very long pack" and FR-006's "exactly" (DEC-F030-19).

## 4. Review results

Analysis report: Critical Issues Count: 0. HIGH 4, MEDIUM 3, LOW 5.

| ID | Severity | Finding | Who decides |
|---|---|---|---|
| C1 | HIGH | FR-012 ("written as the signed-in user") against the plan's reading of P6 and F-020's control. Unresolved (OI-F030-DEC03); the AI path is blocked | Security lead with product owner |
| I1 | HIGH | The plan's text says the AI path is built on the interim; the tasks block it, as the G3 notes order | Approver: confirm the G3 notes take precedence |
| I2 | HIGH | Pack caps conflict with the spec's edge case "A very long pack" and with FR-006 (DEC-F030-19 open) | Product owner with architect, before G5 |
| P1 | HIGH | Constitution P10: T-SPEED-01 and T-OFF-01 are planned after their code as "regression guards", though they could fail first. They should be reported as a P10 gap | Tech lead |
| U1 | MEDIUM | The interim gate tells users "Try again later" for a block that retrying will not lift | Product owner (DEC-F030-16) |
| U2 | MEDIUM | No seeded Approver test user, although Story 3 sc. 9, Story 5 sc. 7 and T030 need one | Tech lead |
| U3 | MEDIUM | FR-030's Engager-export minimum is met only through Fiona's relationship-owner right; the Engager own-record rule is never exercised (tied to DEC-F030-04) | Product owner |

E-reviews: none run at this stage. E04, E07 and E14 run at G5, by the G3 ruling.

## 5. Assumptions and open questions

- **Open decisions**:
  - OI-F030-DEC03 / DEC-F030-03 (security lead with product owner);
  - DEC-F030-19 (product owner with architect);
  - DEC-F030-14: contract parse and lint, first implement task T002; Spectral lint by the tech lead at G5.
- **Proposals to accept at G4**: the interim gate (T013, T-GATE-01) and its wording (U1); DEC-F030-15 (40-task cap).
- **Assumption**: the G3 record's `notes` are part of the approved plan state, so the tasks' departure from plan.md L26–29 is not a contradiction (I1). If the approver disagrees, I1 becomes CRITICAL.

## 6. Changes since last approval

This is the first G4. `spec.md` and `plan.md` are unchanged since G2 and G3 (hashes above).

## 7. Agent self-check

- G3 gate check run: `GATE CHECK PASSED` (**Observed**).
- Prerequisites script run: FEATURE_DIR found, `tasks.md` present (**Observed**).
- Analyze hooks: none registered.
- `spec.md`, `plan.md` and `tasks.md` were not modified. Files written: `analysis.md` (as `prompts/analyze-report.md` requires), `analysis-report.md` and this pack.
- Build, test, lint, type check and scan: `not run` (analyze is read-only; no code exists yet).
- No stop event. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Approve G4 **with conditions**:
1. AI tasks: confirm that T018–T020 stay blocked until DEC-F030-03 is decided.
2. P10 gap: require that T034 records T-SPEED-01 and T-OFF-01 as a "P10 gap" in `implementation-notes.md`. As an alternative, reissue tasks with those tests moved into T012.
3. Approver: have T001 name a seeded Approver user for T021 and T030.
4. Interim message: accept or replace the interim `ai-unavailable` wording.
5. Caps: decide DEC-F030-19 before G5.

Commit `tasks.md` before recording the approval, because it is untracked.
