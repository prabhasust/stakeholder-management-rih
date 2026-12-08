**Blocked** (six tasks open; `npm test` fails on pack 2.13.0; G5 not approved)

# G6 pack — F-023 risk and escalation register — convergence round 2, prepared by the converge agent

Approver: tech lead (held by the product owner under WVR-001). Date: 2026-12-08.

> **Added by the closing implement round, 8 Dec: this pack is out of date; do not decide G6 on it.** Since it was
> written, the Home "Open risks" card is built (FR-031, SC-011, T101), T099 and T100 are done, the screens are retaken
> (T098), F-016 is merged in and the full test run has been made. Current state: `G5-pack.md`. Converge runs again after
> G5; the text below is round 2's record and is not rewritten.

## 1. Outcome

Round 1's tasks T092 to T097 are built. **Three small tasks are appended** as Phase 13. Do not approve G6 yet.

| Task | Gap | Severity | What it means for you |
|---|---|---|---|
| T098 | The screenshots predate three screen fixes and the final F-051 merge (SC-010) | medium | **Nobody has looked at the fixed screens** |
| T099 | A pasted clearing note over 2,000 characters is cut short without a word (FR-011, FR-024) | low | The history could keep half a note |
| T100 | The UI contract does not list the new "too long" message | low | Document only |

**Still open from before:**

| Task | Waiting for |
|---|---|
| T018 | F-016 to merge, then the data reviews `directory-review-GEN-018.yaml` and `change-records-review-GEN-009-R8.yaml` |
| T089 | `gitleaks detect --source . --config .gitleaks.toml --no-banner` (the builder was refused) |
| T091 | Both of the above, then a clean `npm test` |

**Round 1 tasks, checked by reading the new code and tests:**

| Task | Finding |
|---|---|
| T092 | The test-first gap is in the G5 pack, section 3. Your decision is still needed |
| T093 | Every answer-key outcome is sent through its door; a refusal is checked to write nothing |
| T094 | Events, ratings and person pages are compared. The no-contacts flag is compared only for the 10 events the test makes; the 37 seeded rows do not hold it |
| T095 | Over-long title, description and actions are named beside the field |
| T096 | Screenshots sit beside their targets, but are out of date (T098) |
| T097 | A role-filtered request shows that a hidden link makes no match |

## 2. How this run was done

- **G5 is not approved and nothing is merged.** The skill asks for merged G5 pull requests first. Like round 1, this run
  assessed the branch. Reject this pack if you want convergence after G5 instead.
- **Gate check:** before the append only G3 was stale, for `plan.md`, `quickstart.md`, `risk-answer-key.schema.json`
  and `risk-screens-ui.md`, which the tasks told the builder to change. It now also reports **G4 STALE for `tasks.md`**
  because of Phase 13. Re-approve G4 before T098 to T100 are built.
- `check-prerequisites.sh` did not run (not executable); the feature folder was read directly.
- **Scope:** round 2 read what changed since round 1. The classification of unchanged code is carried over from round 1.
- **Observed by this run (simulated):** baseline check, build, lint, type check (pass); 86 risk unit, web unit and
  contract tests (pass); residency (pass, 12 locations unrecorded); Graph scopes (pass); traceability (**fails**).
- **Read from logs, not run here:** the driver's full `npm test` at 2.13.0 (09:26): **111 test files failed, 742 passed,
  2 skipped** (143 tests failed). The system, security and browser suites were not run here.

**Test state.** The errors the builder read, and the one at the end of the log, are the missing GEN-018 review or runs
that need the system to start. That this explains all 111 files is **not proved**. The system and browser results for
T093 to T097 come from a temporary pack 2.11.0 (builder's notes), not from the delivered 2.13.0.

## 3. Requirement classification

All evidence is **simulated** mode. "Met" means the code has a test that passed on pack 2.10.0 or 2.11.0.

| Requirements | Class | Evidence or gap |
|---|---|---|
| FR-001 to FR-005 | met | create, update, rating and form tests; ratings compared with the key |
| FR-006, FR-007, FR-009, FR-010, FR-012 to FR-016 | met | lifecycle, owner, escalation and link tests; answer-key outcomes and events. P10 gap for some tests (section 4) |
| FR-008 | met | `risk-read`, `risk-page`; P10 gap |
| FR-011 | met; one partial | T099 |
| FR-017, FR-018, FR-020 | met | register, matrix and person-page tests against the key |
| FR-019 | met in simulated mode only | ring-fence tests, probe. **Access rules not proved** |
| FR-021 | met in simulated mode only | history and observability tests |
| FR-022, FR-023 | met | page, settings and read tests |
| FR-024 | partial | T099, T100 |
| FR-025 | met in simulated mode; sandbox not run | contract, fault and door tests |
| FR-026 to FR-029 | met; review pending | pack and answer-key tests; data reviews and writing audit (OI-F023-06) are a person's |
| FR-030 | partial | DEC-F023-15 replaces the "type strip"; T098 |
| FR-031 | **missing** | no Home card (OI-F023-12), accepted at G4 |
| NFR-001 | partial, deferred by the owner | quick check only (WVR-PERF-01) |
| NFR-002 | met in simulated mode | accessibility specs; reading level is a person's check |
| NFR-003 | partial on 2.13.0 | `risk-offline` has not passed as a whole there (T018, T091) |
| SC-001 to SC-006, SC-009 | met in simulated mode | on the temporary pack for the answer-key suites |
| SC-007 | partial, deferred by the owner | WVR-PERF-01 |
| SC-008 | partial | `npm test` at 2.13.0 not clean (T018, T091) |
| SC-010 | partial | T098 |
| SC-011 | missing | with FR-031 |

User story acceptance scenarios follow their requirements. Story 2 scenario 6 is missing (FR-031); scenario 7 is
deferred (NFR-001).

**Traceability fails:** no test cites FS-NOT-04, FS-POS-02, FS-R2-02, FS-RPT-01 or FS-SOC-03, which are carried to
other features. The script does not show that FR-031 is unmet.

**Extra work:** "See escalated risks", "New risk" and the quick-create "Risk" entry, each recorded in the notes.

## 4. Decisions for people

| # | Item | Owner |
|---|---|---|
| 1 | No Home "Open risks" card: accept FR-031 and SC-011 as unmet and amend the spec, or plan the card (OI-F023-12) | product owner |
| 2 | After F-016 merges: write the two data reviews | product owner |
| 3 | Accept the Constitution P10 test-first gap (T030, T067, T068, T072, T077) | code gate |
| 4 | Accept the five baseline ids with no test | tech lead |
| 5 | Confirm the new "too long" wording (T095) | product owner |
| 6 | Owners show as "Hub user" until the internal-people sync has run | product owner; F-034 |
| 7 | The word "rating" is allowed in risk screens only; a "Risk matrix" design pattern is proposed | design-system owner |
| 8 | Re-approve G3 and G4 | coordinator |
| 9 | `tests/unit/zz-debug-t016.test.ts` is a debug probe left by an F-014 snapshot; it writes the untracked `test-results/debug-t016.txt`. Remove it outside this feature | code owners |
| 10 | Other open items in the G5 pack, section 6 | their owners |

## 5. What a person must still run in sandbox (NFR-INT-11)

Nothing below has been run. The mocks are early warning only. Full steps: `specs/023-risk-and-escalation-register/sandbox-handoff.md`.

1. `record-store-f023.contract.test.ts` and `record-store-f023-history.test.ts` against the real store.
2. The rating is recalculated inside a change set (OI-F023-01).
3. History and event rows cannot be changed or deleted by the user role (OI-F023-02).
4. The escalation note is hidden wherever the description is (OI-F023-10).
5. Adding and ending links and relations needs edit on the risk and no more (OI-F023-11).
6. **PROPOSAL** (not in the hand-off file): register, matrix, role filter and direct link as two users in different
   teams, and the access-log entry for a restricted read (FR-019, FR-021).

## 6. Acceptance

Draft scenarios: `specs/023-risk-and-escalation-register/uat.md` (UAT-17 added). People run them; none has been run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/023-risk-and-escalation-register/spec.md` | approved | `48f3da5ac64c` |
| `specs/023-risk-and-escalation-register/plan.md` | as on branch | `a35a59826a70` |
| `specs/023-risk-and-escalation-register/tasks.md` | with Phase 13 | `d822332159b5` |
| `specs/023-risk-and-escalation-register/implementation-notes.md` | as on branch | `136a0a39f082` |
| `specs/023-risk-and-escalation-register/uat.md` | draft | `26933df59f67` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/packs/023-risk-and-escalation-register/G5-pack.md` | as on branch | `30b2dd08681f` |
| `data/synthetic/answer-key/risk-answer-key.json` | pack 2.13.0 | `520525eab443` |
