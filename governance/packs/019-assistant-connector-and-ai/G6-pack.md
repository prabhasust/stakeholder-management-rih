Ready for review

# G6 pack — F-019 Assistant Connector and AI Controls — convergence — prepared by agent for human review

Stage: converge (B09), 2026-12-06, second run. The 2026-12-05 pack was withdrawn by CF1 and is replaced by this one. The agent approves nothing and made no commit, push or pull request. Every run below was in **simulated** mode.

**Outcome: `tasks_appended`.** The implementation meets the spec, plan and tasks with two exceptions. The first is decided: T012's version step waits for the rebase (CF1, mid-build decision 6). The second is two small gaps around the sandbox token source, for which this run appends **Phase 12: Convergence, T043 and T044**. Neither changes behaviour in simulated mode. Three open items need a person, not a task (§5).

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` (unchanged) | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` (unchanged) | `c208ad21735d` |
| `specs/019-assistant-connector-and-ai/tasks.md` (Phase 12 appended; nothing else changed by this stage) | `2894a28a84f8` |
| `specs/019-assistant-connector-and-ai/uat.md` (new draft, D09: 18 simulated and 3 sandbox scenarios, all `not run`) | `8e268e5c26bf` |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` (unchanged by this stage) | `ed17d4827cec` |
| `specs/019-assistant-connector-and-ai/data-model.md` (changed by T042, §12, four rows) | `f8392521accb` |

The code is branch `sdd/F-019` at `7a3a7ed`. Read in this order:
1. `implementation-notes.md` §8 ("How to read this change");
2. §7a (the mid-build decisions);
3. §3 and §5 below.

**Stale approvals (expected at this stage, AGENTS.md rule):**
- `check_gate.py --feature 019 --gate G4` → `GATE CHECK FAILED`, with one item: **G3 STALE on `data-model.md`** (**Observed**).
- T042, an approved convergence task, told the implementer to add four rows to data-model §12. `git diff c50e7fe^ c50e7fe` shows exactly those 4 insertions (**Observed**).
- Under that rule this run went on. A person re-approves `data-model.md`, `connector-specification.md` §8 and `architecture/change-requests.md` (CR-F019-05) at the code gate.
- `tasks.md` now carries Phase 12, so G4 also reads STALE from here on.
- The mandatory `before_converge` hook (govgates check) ran the same check, with the same result.

## 2. Summary in five lines

1. All 34 FRs, 4 NFRs and 15 SCs have code and passing tests in simulated mode, except where a person's decision is pending (§3). `check_traceability.py --stage converge`: PASSED (**Observed**).
2. Full suite: 618 files, 616 passed, 2 failed. Both failures are the known CF1 pack-version case (T-SEED-01, plus `records-offline`'s offline child run of it). They clear at the rebase that sets the version (**Observed**).
3. **F1, HIGH (T043):** the sandbox token source is not built: no on-behalf-of exchange for the assistant's audience. In sandbox the ask route answers 503. T-OBO-01, which the hand-off gives the security lead for G6, therefore cannot be run. The hand-off and the release notes do not say so.
4. **F2, MEDIUM (T044):** the "no token for the user" branch (`ask-route.ts:140`, data-model §1's exchange-failure row) has no test.
5. Everything here is early warning from mocks. Evidence for access rules, AI behaviour and the on-behalf-of exchange comes only from sandbox (§3, "What a person must run").

## 3. Trace coverage

**Checked:**
- FR-001 to FR-034, NFR-001 to NFR-004 and SC-001 to SC-015;
- the acceptance scenarios of Stories 1 to 7;
- DEC-F019-01 to DEC-F019-15, CR-F019-01 to CR-F019-05, plan architecture S1 to S7;
- constitution P1 to P20.

| Classification | Requirements | Evidence (mode) |
|---|---|---|
| **Met** | FR-001 to FR-006, FR-008 to FR-013, FR-015 to FR-019, FR-021 to FR-030, FR-032 to FR-034; NFR-001 to NFR-003; SC-001 to SC-015 (simulated) | The suites named in `implementation-notes.md` §7, all passing this session (**Observed**, simulated). T-PERF-01: 65 of 65 within 30 s; T-START-01: ready in 710 ms (§7, T035 row; simulated, not real timing) |
| **Partial, by decision** | FR-031 and NFR-004: the seeds stay at 2.5.0, so the version case fails | CF1, mid-build decision 6; T012 at the rebase |
| **Met since (pr feedback 1 item 1)** | FR-007: a document source is logged as the uuid v5 of `<driveId>:<itemId>` (option (a)); data-model §5.2 updated | T-LOG-01 document case (`assistant-ai-query-entry.test.ts`), `assistant-document-log-id.test.ts` |
| **Recorded and handed on (T043, done)** | FR-014 and plan S7: the sandbox token source is not built, so sandbox answers 503 | `connectors/assistant/SPEC.md` "Not built"; T-OBO-01 precondition in `sandbox-handoff.md`; carrier `[NEEDS CLARIFICATION]`, owner the architect |
| **Met since (T044, done)** | data-model §1 `ai_unavailable` row (exchange failure) | New T-FLT-07 case in `assistant-faults.test.ts` |
| **Partial, cross-feature** | US4-s12: a scenario-engine `fault.set` reaches the engine's own SYS-009 run, not the one the backend's CON-11 uses | T-MCK-06 passes on the engine run; `run-book.md` §3; open question 4 |
| **Handed on** | FR-020 (withdrawn), FS-ASK-05, FS-ASK-07, FS-AIC-02/03/05, FS-BRF-04, NFR-AI-02/03/10/11/12, NFR-INT-12, SIM-M365-06, SIM-MCK-03, SIM-CON-09 | `sandbox-handoff.md`; `tests/unit/f019-carried-requirements.test.ts` passes |
| **Extra (unrequested)** | None new. T042's four settings are now in data-model §12 | — |

**What a person must run in sandbox (NFR-INT-11, P18)** — nothing in this pack counts as this evidence:
- T-OBO-01, which first needs the token source (T043);
- T-SBX-00 and T-SBX-01;
- T-WRT-03;
- the sandbox contract tests;
- the 50 × 4 permission pack (IT-33, IT-115).

All of these only after OI-01, OI-02, OI-05 and OI-09 close. These are UAT-19 to UAT-21 in `uat.md`.

## 4. Review results

### Convergence findings

| ID | Gap | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| F1 | partial | HIGH | FR-014; plan S7; data-model §1 | In sandbox, `createSimulatedAssistantServices` returns `undefined`, so the route answers 503. No on-behalf-of code exists in the product (F-005 and F-006 record the same gap). `sandbox-handoff.md` row T-OBO-01 asks for a check that cannot run. `release-notes.md` says "Simulated and sandbox modes" | T043 (record it and hand it on; no product code) |
| F2 | partial | MEDIUM | data-model §1; FR-010 | No test drives `assistantTokenFor` → `undefined` | T044 |
| F3 | partial | HIGH (pending decision) | FR-007 | Document ids are logged as `invalid:<length>` | **Resolved** by pr feedback 1 item 1: option (a), uuid v5 |
| F4 | partial | LOW | US4-s12 | The engine fault does not reach the backend's run | none: F-043 run model; open question 4 |
| — | partial | — | FR-031, NFR-004 | The CF1 version case | none: T012 at the rebase |

**Summary metrics:**
- Checked: 34 FRs, 4 NFRs, 15 SCs, the scenarios of 7 stories, 15 plan decisions, 5 CRs, 7 sequences and 20 constitution principles.
- Findings by gap type: missing 0, partial 5, contradicts 0, unrequested 0.
- Findings by severity: CRITICAL 0, HIGH 2, MEDIUM 1, LOW 1, plus 1 by decision.

### P10 gaps for the code gate (reported, not tasks)

`implementation-notes.md` §3 lists the tests that passed on their first run, each with the reason and a broken copy that fails. T044 will add one more of this kind.

## 5. Assumptions and open questions

| # | Question | Owner |
|---|---|---|
| Q1 | G5 is not approved and no G5 PR is merged (`governance/approvals/019-…/` holds G2 to G4). This run went ahead, as the 2026-12-05 run and F-010's and F-013's convergence did. Confirm the order | Tech lead |
| Q2 | Which feature builds the product-wide sandbox on-behalf-of token source (F-005, F-006 and F-019 all lack it)? T043 records it as `[NEEDS CLARIFICATION]` | Architect |
| Q3 | FR-007 document ids: proposal (a) or (b) of mid-build decision 1. **Decided (a)** by pr feedback 1 item 1; the decision record is a PROPOSAL for the product owner to file in `governance/decisions/` | Architect with the F-006 owner |
| Q4 | Should a scenario-engine `fault.set` on SYS-009 reach the backend's CON-11 run (US4-s12)? Changing this changes F-043 | F-043 owner |
| Q5 | Re-approve `data-model.md` §12, `connector-specification.md` §8 and CR-F019-05; accept or refuse each cross-feature edit | Architect; F-003, F-005, F-006, F-009, F-013, F-043, F-048 owners |
| Q6 | The architecture §10 differences (`implementation-notes.md` §5, items 1 to 4) | Architect |
| Q7 | Spec wording (§4 item 1); T-NOC-01's deviation; interim links (mid-build decisions 2, 4, 7) | Product owner; F-013 and F-024 owners |
| Q8 | Spectral lint of the four contracts and the `srih-errors-use-problem-details` decision (due by G5) | Tech lead |
| UAT | Run `uat.md` (all `not run`) | Product owner and testers |

## 6. Changes since last approval

G6 has not been approved before (the 2026-12-05 pack was rejected by CF1). This stage changed only:
- `tasks.md`: Phase 12 appended;
- `uat.md`: re-drafted for the finished feature;
- this pack.

No code, `spec.md` or `plan.md` changed.

## 7. Agent self-check

- Rules followed: A1, A4, A6 and the converge skill. No human-owned file was edited. `tasks.md` was changed only by appending.
- The prerequisite script `.specify/scripts/bash/check-prerequisites.sh` did not run: the file is not executable, and running it through `bash` needed an approval. The feature folder was taken from `.specify/feature.json`, and the three required files were seen to exist.

| Check | Command | Result (**Observed**, this session) |
|---|---|---|
| Gate | `check_gate.py --feature 019 --gate G4` | FAILED, G3 STALE on `data-model.md` only (expected; §1) |
| Build | `npm run build` | passed |
| Lint | `npm run lint` | passed |
| Type check | `npm run type-check` | passed (run after the suite finished) |
| Tests | `npm test` | 618 files: 616 passed, 2 failed. Tests: 5,389 passed, 2 failed, 19 skipped, 4 todo; 227 s. Both failures are the CF1 version case |
| Traceability | `check_traceability.py --feature 019 --stage converge` | PASSED |
| Residency | `check_residency.py` | PASSED, 0 region problems (12 unrecorded locations, warnings) |
| Graph scopes | `check_graph_scopes.py` | PASSED, 0 problems |
| Scan | gitleaks | **not run** (not installed) |
| Spectral | `spectral lint` | **not run** (not installed) |

- Injection suspects: none. Stop events: none in this run.

## 8. Recommendation (the agent's, not a decision)

Approve G6 with T043 and T044 as conditions, so `/speckit-implement` can complete them. Both are small, and neither touches product behaviour. Answer Q2 to Q4 at G5. Then run converge again: it should find no remaining work apart from T012 at the rebase.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` | G3-approved | `c208ad21735d` |
| `specs/019-assistant-connector-and-ai/data-model.md` | G3 + T042 | `f8392521accb` |
| `specs/019-assistant-connector-and-ai/tasks.md` | after Phase 12 | `2894a28a84f8` |
| `specs/019-assistant-connector-and-ai/test-strategy.md` | G3 | `a6d5fe2e7916` |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` | after the restart run | `ed17d4827cec` |
| `specs/019-assistant-connector-and-ai/sandbox-handoff.md` | T037 | `23fba128e166` |
| `specs/019-assistant-connector-and-ai/connector-specification.md` | G3 + T042 | `dd384d1f270a` |
| `specs/019-assistant-connector-and-ai/architecture/change-requests.md` | with CR-F019-05 | `752e831c1249` |
| `specs/019-assistant-connector-and-ai/review/convergence-feedback-1.md` | Decision CF1, 2026-12-06 | not hashed |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
