**Blocked** (six convergence tasks and three earlier tasks open; G5 not approved)

# G6 pack — F-023 risk and escalation register — prepared by the converge agent for human review

Approver: tech lead (held by the product owner under WVR-001). Date: 2026-12-08.

## 1. Outcome

**Six tasks appended** to `tasks.md` as Phase 12 (T092 to T097). Do not approve G6 until they are built or you drop them.

| Task | Gap | Severity | What it means for you |
|---|---|---|---|
| T092 | No failing run is recorded before the code for the tests of T030, T067, T068, T072 (page spec) and T077 (links spec) (Constitution P10) | critical (a constitution rule) | Nothing on screen. P10 says the code gate decides this; the G5 pack does not mention it |
| T093 | Most expected allow and refuse results in the answer key are never run: only `update`, from four case groups (SC-003, SC-005, SC-006) | high | Hand-picked tests cover escalate, clear, close and archive. Whether the hub matches the key for each user is unknown |
| T094 | Of 47 expected escalation events one is compared; expected ratings are never read; person pages are not compared (SC-001, SC-003, SC-006) | high | As above |
| T095 | A title over 200 characters is answered "Enter a title." (FR-024) | medium | A wrong message on the risk form |
| T096 | The G5 pack does not put each screenshot next to the target (FR-030, SC-010) | low | Harder to judge the screens |
| T097 | The ring-fencing list names a test for the role filter that makes no role-filtered request (FR-019) | low | The role filter is compared with the key in `risk-register.test.ts`; the list points at the wrong file |

No missing P1 behaviour was found apart from the Home card (section 4). That is from reading the code and a sample of
the pictures, not from running the app.

**Still open from before** (not repeated as new tasks):

| Task | Waiting for |
|---|---|
| T018 | A person's data review records `directory-review-GEN-018.yaml` and `change-records-review-GEN-009-R8.yaml`, then a clean `npm test` |
| T089 | `gitleaks detect` |
| T091 | Both of the above |

## 2. How this run was done

- **G5 is not approved and nothing is merged.** The skill asks for merged G5 pull requests first. This run assessed the
  branch, as the F-051 convergence did. **Confirm that order**, or reject this pack and converge again after G5.
- G4 check before the append: only G3 was stale, for `plan.md`, `quickstart.md`, `risk-answer-key.schema.json` and
  `risk-screens-ui.md`, which T003, T014 and T087 told the builder to change. It now also reports **G4 STALE for
  `tasks.md`** because of Phase 12. G4 needs re-approval before T092 to T097 are built.
- `check-prerequisites.sh` did not run (not executable). The feature folder was read directly.
- The one hook before convergence (`speckit.govgates.check`, the G4 check) was not invoked as a command; its gate script
  was run directly before the append, with the result above. There is no hook after convergence.
- **Observed here (simulated):** baseline check (pass); 86 risk unit, web unit and contract tests (pass); type check
  and lint (pass); residency (pass, 12 locations unrecorded); Graph scopes (pass); traceability (**fails**, section 3).
- **Not run here:** build, full `npm test`, system, security and browser suites, speed check, secret scan.

**Test state (Inferred from the notes).** The system, security and browser tests last ran green, apart from the failures
the notes explain, on **pack 2.10.0**. On the delivered pack 2.13.0 the local system does not start: 742 test files
passed and 108 failed. That the missing review record explains every failure is not proved. One browser test
(`register-tree`, F-014's) failed in both full runs.

## 3. Requirement classification

All evidence is **simulated** mode. "Met" means the code was read and has a test that passed on pack 2.10.0.

| Requirements | Class | Evidence or gap |
|---|---|---|
| FR-001, FR-002, FR-003, FR-005 | met | `risk-create-update`; form limits message in T095 |
| FR-004 | met | `risk-rating-bands`, `risk-settings`, `risk-register` |
| FR-006, FR-007, FR-009 | met; proof partial | `risk-lifecycle`, `risk-owner-change`; T092, T093 |
| FR-008 | met | `risk-read`, `risk-page`; T092 |
| FR-010 to FR-014 | met; proof partial | escalation tests; T093, T094 |
| FR-015, FR-016 | met; proof partial | `risk-links`, `risk-relations`; T093 |
| FR-017, FR-020 | met | `risk-register` against the key |
| FR-018 | met; proof partial | `risk-person-pages`; T094 |
| FR-019 | met in simulated mode only | ring-fence tests, probe; T097. **Access rules not proved** |
| FR-021 | met in simulated mode only | history and observability tests |
| FR-022, FR-023 | met | page, settings and read tests |
| FR-024 | partial | T095 |
| FR-025 | met in simulated mode; sandbox not run | contract, fault and door tests |
| FR-026, FR-028, FR-029 | met; review pending | pack tests; data review records and writing audit (OI-F023-06) are a person's |
| FR-027 | met (the key records the results); use of it partial | T093, T094 |
| FR-030 | partial | DEC-F023-15 replaces the "type strip"; T096 |
| FR-031 | **missing** | no Home card (OI-F023-12), accepted at G4 |
| NFR-001 | partial, **deferred by the owner** | quick check only (WVR-PERF-01; record pending) |
| NFR-002 | met in simulated mode | accessibility specs; reading level is a person's check |
| NFR-003 | met | `risk-offline` |
| SC-002, SC-004, SC-009 | met in simulated mode | register, ring-fence, escalation and door tests |
| SC-001, SC-003, SC-005, SC-006 | partial | T093, T094 |
| SC-007 | partial, deferred by the owner | WVR-PERF-01 |
| SC-008 | met; `npm test` at 2.13.0 not clean | T018 |
| SC-010 | partial | T096 |
| SC-011 | missing | with FR-031 |

**User story acceptance scenarios** follow their requirements above. Story 2 scenario 6 is missing (FR-031); Story 2
scenario 7 is deferred (NFR-001).

**Traceability fails:** no test cites FS-NOT-04, FS-POS-02, FS-R2-02, FS-RPT-01 or FS-SOC-03, which are carried to
other features. The script does not show that FR-031 is unmet.

**Extra work found:** "See escalated risks", "New risk" and the quick-create "Risk" entry. Each is recorded in the notes
and none needs a task.

## 4. Decisions for people

| # | Item | Owner |
|---|---|---|
| 1 | No Home "Open risks" card: accept FR-031 and SC-011 as unmet and amend the spec, or plan the card (OI-F023-12) | product owner |
| 2 | Write the two data review records, so the tests can run on pack 2.13.0 | product owner |
| 3 | Accept the P10 gap of T092 | code gate |
| 4 | Accept the five baseline ids with no test | tech lead |
| 5 | Owners show as "Hub user" in the screenshots until the internal-people sync has run | product owner; F-034 |
| 6 | The word "rating" is allowed in the risk screens only; a "Risk matrix" design pattern is proposed | design-system owner |
| 7 | Re-approve G3 and G4; record WVR-PERF-01 | coordinator; product owner |
| 8 | `test-results/debug-t016.txt` is untracked and not F-023's; do not commit it by accident | whoever commits |
| 9 | Other open items in the G5 pack, section 5 | their owners |

## 5. What a person must still run in sandbox (NFR-INT-11)

Nothing below has been run. The mocks are early warning only. Full steps: `specs/023-risk-and-escalation-register/sandbox-handoff.md`.

1. `record-store-f023.contract.test.ts` and `record-store-f023-history.test.ts` against the real store.
2. The rating is recalculated inside a change set (OI-F023-01).
3. History and event rows cannot be changed or deleted by the user role (OI-F023-02).
4. The escalation note is hidden wherever the description is (OI-F023-10).
5. Adding and ending links and relations needs edit on the risk and no more (OI-F023-11).
6. **PROPOSAL** (not in the hand-off file): the register, matrix, role filter and direct link as two users in different
   teams, and the access-log entry for a restricted read (FR-019, FR-021).

## 6. Acceptance

Draft scenarios: `specs/023-risk-and-escalation-register/uat.md`. People run them; none has been run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/023-risk-and-escalation-register/spec.md` | approved | `48f3da5ac64c` |
| `specs/023-risk-and-escalation-register/plan.md` | as on branch | `a35a59826a70` |
| `specs/023-risk-and-escalation-register/tasks.md` | with Phase 12 | `65e1e1b130c4` |
| `specs/023-risk-and-escalation-register/implementation-notes.md` | 8 Dec 2026, uncommitted | `cb25648a5786` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/packs/023-risk-and-escalation-register/G5-pack.md` | as on branch | `1ff37fe1f286` |
| `data/synthetic/answer-key/risk-answer-key.json` | pack 2.13.0 | `520525eab443` |
