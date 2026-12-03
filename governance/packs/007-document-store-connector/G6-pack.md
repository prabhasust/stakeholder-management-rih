**Blocked.** The convergence assessment found 5 remaining items, appended as Phase 11 (T096 to T100). One is CRITICAL (constitution P10) and two are HIGH. G6 should not be approved until `/speckit-implement` closes them and a further converge run finds none.

# G6 pack — 007-document-store-connector — prepared by agent for human review

Stage: converge (B09), 2026-12-03, run on the worktree `sdd/F-007` at `69467f2` plus the uncommitted files below. Simulated mode only. No commit (the coordinator commits). The agent prepared this pack and approves nothing.

## 1. What you are approving

This run changed three files, all uncommitted:

| File | SHA-256 (12) | Change |
|---|---|---|
| `specs/007-document-store-connector/tasks.md` | `16d69fff9d7e` | Appended `## Phase 11: Convergence` (T096 to T100); nothing else changed |
| `specs/007-document-store-connector/uat.md` | `4d539e183e7e` | New: D09 draft, 18 scenarios, not run |
| `governance/packs/007-document-store-connector/G6-pack.md` | (this file) | Rewritten for this converge run |

Changes from the implement round, still uncommitted and not made by this run: `implementation-notes.md` (`0d8e82f149c1`) and the T027 and T092 ticks in `tasks.md`. `governance/approvals/007-document-store-connector/G4.yaml` is also modified in the worktree; a person changed it, not the agent.

**Gate state (Observed):** `check_gate.py --feature 007 --gate G4` fails only on G3 STALE for these two files:
- `plan.md` (`c8c160772b3f`): T001 and G4 decision 3.
- `contracts/document-store-graph.openapi.yaml` (`481394dc3a9d`): 1.1.0, from convergence feedback item 2.

Both are expected under AGENTS.md "Stale approvals during implement and converge", and a person re-approves them at the code gate. The list of plan documents and other features' contracts to re-approve is unchanged from the previous pack. It includes `mock-specification.md`, `connector-specification.md`, `test-strategy.md`, `docs/architecture/architecture.md`, F-008 `pack-additions.schema.json` and F-048 `local-pack.schema.json` (CR-F007-02).

**G5:** there is no G5 approval record and no pull request for F-007. Under the sdd driver the coordinator commits to `sdd/F-007`, and the code gate follows convergence. This run went ahead on that basis. A person confirms the order.

## 2. Summary in five lines

1. The full suite is green (**Observed**, simulated): `npm test` gave 448 files, 3,591 passed, 2 skipped, 0 failed. Type-check, lint and build exit 0.
2. **CRITICAL (P10, T096):** the store drops a kept extra field whose value is not plain. This behaviour is not in the feedback's text and has no test, so it was never seen failing.
3. **HIGH (T097):** if the list item fields update fails after the file is uploaded, `storeDocument` returns before CON-12 `applyLabels`, so the file stays stored with no label (FR-035). A kept text field over 255 characters makes this happen on every repeat.
4. **HIGH (T098):** `npm run probe` does not run the four document doors. FR-019, quickstart step 9 and T051's test line are therefore only partly met; the doors run in a vitest file only.
5. **MEDIUM (T099, T100):** the connector-level audit test leaves out the SYS-010 label events (G4 decision 2), and T-SET-03 still fails intermittently.

## 3. Trace coverage

**Convergence findings**

| ID | Gap type | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| C1 | unrequested, contradicts | CRITICAL | Constitution P10; FR-016 | `document-store-connector.ts` `filterExtraFields` drops non-plain kept values; no test asserts it (`document-store-data-class.test.ts` has 3 cases, none for it) | T096 |
| C2 | contradicts | HIGH | FR-035, FR-010, SC-013 | `storeDocument` step 4a awaits `updateListItemFields` before step 5 `applyLabels`, so a throw skips the label. The mock returns 400 for text over 255 (`operations.ts` `MAX_FIELD_TEXT`), and no check runs before the upload | T097 |
| C3 | partial | HIGH | FR-019, US7-s12, NFR-RF-04 | `probe.ts` never calls `probeDocumentDoors`. The probe report `416fb69a927b…` holds no `document-list/-details/-download/-direct-link` door | T098 |
| C4 | partial | MEDIUM | FR-034, FS-ACC-08 (G4 decision 2) | `test-strategy.md` T-MCK-09 note: the connector-level test sends label calls to the CON-12 double, so the `applyLabels` events are not checked end to end | T099 |
| C5 | partial | MEDIUM | FR-008, SC-012 | `implementation-notes.md` §4d: T-SET-03 failed in 1 of 4 full runs; not investigated. It passed in this run | T100 |

**Classification** (evidence **Observed** in this session, simulated mode, unless marked)

| Items | Status |
|---|---|
| FR-001 to FR-009, FR-011 to FR-015, FR-017, FR-018, FR-020 to FR-033, FR-036, FR-037 | **Met (simulated).** Each has passing tests (traceability table, full run) |
| FR-008 | **Met, partly:** the T-SET-03 flake (C5) |
| FR-010, FR-035 | **Partial:** C2 |
| FR-016 | **Met** for the seven classes (T-DCF-01). The extra drop rule is **untested** (C1) |
| FR-019 | **Partial:** C3 |
| FR-034 | **Partial:** C4 |
| NFR-001 | In transit: met (simulated, T-TLS-01). At rest: a person, sandbox |
| NFR-002 | Limiter: met (T-RATE-01). 50% headroom: moved to F-036, **not passed** |
| NFR-003, NFR-004 | Met (offline suite; `check_residency.py` PASSED) |
| SC-001 to SC-014 | Met in simulated mode except SC-013 (C2) and SC-012 (flake). SC-013's F-018/F-024 clause is a hand-off check (T089) |
| Extra (built but not asked) | C1. Helper modules (`failure.ts`, `graph-operations.ts`, `folder-directory.ts`, `move-repeat.ts`) are internal structure, recorded in the implementation notes §4a, and add no behaviour |

**Traceability** (`check_traceability.py --feature 007 --stage implement`, **Observed**): FAILED only on FS-ACC-06, FS-CAP-09, FS-DOC-02, FS-DOC-03, NFR-AI-04 and NFR-DAT-04. Their carriers are recorded in implementation notes §4f, and the G4 note accepted them.

**Evidence that counts only from sandbox mode (NFR-INT-11), still to be run by a person** (`sandbox-handoff.md`):
- folder permissions and access rules on real SharePoint (T-PAR-01)
- labels applied and read through real Purview
- the DS-10 remove check against real folder permissions
- the Microsoft 365 audit feed for documents (FS-ACC-08)
- encryption at rest (NFR-001)
- the [Confirm] vendor facts (DEC-F007-11, OI-F007-RB)
- the list item fields permission and columns

Every access, label and audit result in this pack comes from mocks and is early warning only.

**Gate evidence (B09 rule 7):**
- Ring-fencing: the four document doors pass in vitest (T-RFP-01) but are not in the probe pack (C3).
- Connector parity: T-PAR-01 not run (a person, sandbox).
- Accessibility: not applicable (no screen).
- Performance: FS-ACC-07 met with fake timers; headroom moved to F-036.

## 4. Review results

No independent E-review was run, and the agent did not arrange its own review. Critical and High findings: C1, C2, C3 above.

## 5. Assumptions and open questions (owners)

| Item | Owner |
|---|---|
| T096: keep the non-plain drop (with a test) or remove it | Product owner, tech lead |
| T097 (a): drop and name a kept field outside `ListItemFields`. **ASSUMPTION:** this follows the existing §5 rule rather than a new refusal. A person may prefer a `bad_data` refusal before any call | Product owner |
| G5 before or after converge under the sdd driver (§1) | Tech lead |
| [Confirm] list item fields: library columns and the delegated permission (`Sites.ReadWrite.All` per Graph, against `Files.ReadWrite.All` proposed) | Security lead, before the first sandbox run |
| Spectral lint (deadline G5); security scan not available (carried to G7) | Tech lead |
| I-05 residual risk; other `sandbox-handoff.md` items | As listed there |
| `npm run generate` prints "12 Evoenergy accounts" and `world-facts.json` names a real organisation. Added by F-003 and F-048, not F-007; outside this feature's scope | Product owner |

## 6. Changes since last review

- `tasks.md`: Phase 11 appended (T096 to T100).
- `uat.md`: new.
- This pack.

No code, test, seed, spec, plan or contract changed.

## 7. Agent self-check

- Only a Convergence phase was appended to `tasks.md`. No human-owned file was edited, nothing was committed, and nothing was approved.
- The prerequisite script `.specify/scripts/bash/check-prerequisites.sh` was refused by permissions. The feature folder was read from `.specify/feature.json` instead.
- Checks run this session (**Observed**, 2026-12-03):

| Check | Result |
|---|---|
| `npm test` | exit 0: 448 files, 3,591 passed, 2 skipped |
| `npm run type-check` | exit 0. A first run during the full test run hit a temporary `tests/e2e/__probe` file that a test creates; the re-run is clean |
| `npm run lint`, `npm run build` | exit 0 |
| `check_residency.py` | PASSED (0 region problems, 12 unrecorded locations) |
| `check_graph_scopes.py` | PASSED |
| `npm run probe` | `result=incomplete`; no document door in the report |
| `check_traceability.py` | FAILED on the six carried IDs only |
| End-to-end suite | **not run** |
| Security scan | **not run** (no command; gitleaks not installed) |
| `start:local` | **not run** in this session |

- Stop events: none. The expected G3 STALE was noted and the run carried on (AGENTS.md). Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Reject G6 for now. Run `/speckit-implement` on T096 to T100, then converge again. When a converge run finds nothing, approve G6 together with the plan documents and CR-F007-02 contracts listed in the previous pack.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | re-approved at G4 | `faeba7bbea25` |
| `specs/007-document-store-connector/plan.md` | G3 STALE (expected) | `c8c160772b3f` |
| `specs/007-document-store-connector/tasks.md` | G4 + ticks + Phase 11 | `16d69fff9d7e` |
| `specs/007-document-store-connector/implementation-notes.md` | implement round | `0d8e82f149c1` |
| `specs/007-document-store-connector/quickstart.md` | G3 | `bbb82ea4ce57` |
| `specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml` | 1.1.0, G3 STALE (expected) | `481394dc3a9d` |
| `specs/007-document-store-connector/review/convergence-feedback-1.md`, `-2.md` | same text | not hashed |
| `.specify/memory/constitution.md` | current | `37cd950b5362` |
| `connectors/document-store/document-store-connector.ts` | `69467f2` | `5afd8dc08f61` |
| `mocks/ring-fence-probe/probe.ts` | `69467f2` | `1d8d9bf4262e` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not hashed |
