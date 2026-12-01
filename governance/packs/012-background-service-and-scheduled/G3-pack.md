Ready for review

# G3 pack — F-012 Background Service and Scheduled Work — prepared by agent for human review (revision 2, after plan feedback 1)

Approver: architect (held by the product owner under WVR-001). The G3 approval also re-approves the changed `spec.md` (G2 re-approval, section 6). Plan feedback 1 decided DEC-F012-01, -03, -04, -05 and the blocking finding (DEC-F012-06). Three items stay open by design (section 5). The agent recommends approving (section 8).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/012-background-service-and-scheduled/spec.md` (changed; G2 re-approval) | `c5c7fc6d6cfa8c88780753a6af2142285a8d5df7225ed7ea738c126309e7a7af` |
| `specs/012-background-service-and-scheduled/plan.md` | `474f7808b5a0afbd78a985a96405039ac20177be3bea4795160389fec078aa52` |
| `specs/012-background-service-and-scheduled/research.md` | `be80dcb04abf9ec678607799cdf83f80ea4bd036e5935dc8640b5298b05030be` |
| `specs/012-background-service-and-scheduled/data-model.md` | `81e43bac7c5c39968e8e4542b98db8831b26b12b1ab668a27f0d20170c628ce3` |
| `specs/012-background-service-and-scheduled/quickstart.md` | `506be157544ec0607e0b85993fe290f7c8d4076e88320937ef6bed2775c04f81` |
| `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` | `22db4c831cae58fe334be897e3cc6614c968795f2ceebd1a2d0e1c94e51a9fd9` |
| `specs/012-background-service-and-scheduled/contracts/power-automate-flows.openapi.yaml` | `2751e623ae5d83c19ace0f825505ff8da22d63420a36a9de14d7b0e13ac435de` |
| `specs/012-background-service-and-scheduled/contracts/job-events.schema.json` | `8041027d0f5675dd875c8c0526a7dbcc915de9eae1f0bcb32b0e9aa5c9024265` |
| `specs/012-background-service-and-scheduled/contracts/flows-seed.schema.json` | `9f9c456dba45860336cad690d84e951fc26702e21dc32b901673ba48c2752102` |
| `specs/012-background-service-and-scheduled/architecture/ADR-001-service-runtime-and-layout.md` | `a04672221a6c045a95907f812282f11b5bc5c05d3982148dcb8a8d49a85ec219` |
| `specs/012-background-service-and-scheduled/architecture/ADR-002-background-service-over-flows.md` | `a8181cb3a952661cb02a0a9e0ae1258f4c21a54b6666ed8775dcb3f297beca45` |
| `specs/012-background-service-and-scheduled/architecture/ADR-003-job-state-behind-ports.md` | `e67b58c2fb2c847b44ab1acba970b7c005302040390abb088046654de26f05f3` |
| `specs/012-background-service-and-scheduled/architecture/ADR-004-interval-scheduler.md` | `00707e91766b8892717c53a7a603009b46116b770483ca037b4624df17265517` |
| `specs/012-background-service-and-scheduled/connector-specifications/CON-09.md` | `b8abd55c19e2ad24ab3fdb39b83b87287cd7014f08f286b4627fb1d4825d4a99` |
| `specs/012-background-service-and-scheduled/mock-specifications/flows-mock.md` | `bc4f9798787d3a8c7c9607976c148678442a5700e7e741c364d6d1c2e891df89` |
| `specs/012-background-service-and-scheduled/threat-model.md` | `3bf7e65960e95641c30c26ea400f9d937d9e8300d8d0a74c71301ec40df0af44` |
| `specs/012-background-service-and-scheduled/nfr-verification-plan.md` | `1698ae147487305193cca72feaa6a4d64ce7b58e8b46a146dee19449c1979292` |
| `specs/012-background-service-and-scheduled/test-strategy.md` | `d94fc505031380e0b1306fcdd1925d2f9d4e7666133fd1bed0e221cf2681e433` |
| `specs/012-background-service-and-scheduled/cost-model.md` | `17cb9b99e1d875928c4dfa9a9bbadd97f279122b1b1e6b1b8b11609b5275c490` |
| `specs/012-background-service-and-scheduled/ring-fencing-residency.md` | `d8fa366af7542ad5333af06a043a70dfd76150771db67d7a4783c8364360cf3e` |
| `specs/012-background-service-and-scheduled/checklists/spec-changes.md` | `ff6a37c337763deb31560ff1e7230ed8e6438f086ab3c3be6d5d87c67bc77300` |
| `specs/012-background-service-and-scheduled/checklists/open-items.md` | `242c4cfa6f0ff31f241e162ad9b049b9c202bcf5739ad94dd1ac594b0ef633fc` |
| `docs/architecture/architecture.md` (proposed change) | `d8adc0dcd514bcc9b642d3ae521c3194ad14ea2cf99fd95422b222f5f1591cad` |

Hashes from `python3 governance/scripts/check_gate.py --hash …` on the files as they are now (**Observed**). `plan.md`, `threat-model.md` and the contracts changed after the first pack, so their hashes differ from it. The pack file itself and `review/impact.md` are not hashed.

## 2. Summary in five lines

- `services/background/` becomes a three-layer service (api → domain → ports) in TypeScript on Node.js 24.18.0 with `node:http` and no new package (ADR-001). It runs one **synthetic test job** on an interval schedule and on a manual trigger. Missed times run once, late, with the count (ADR-004, D-Q4). The scheduler reads the last scheduled time from the newest `schedule` entry in `RunHistoryStore`.
- **Caller check fixed (DEC-F012-06)**: no environment profile means rule `client`; `main.ts` refuses to start in a client environment profile with the mock-token verifier or the `simulation` rule; the mock-token verifier is now in `tests/stand-ins/` and `main.ts` takes the verifier as a required argument; threat T-21 and security test TS-39 cover it.
- Items that keep failing are held aside, and each raises exactly one five-field support alert (the sink dedupes on `alertId`). Run history holds references, counts and, for a discard, a **fixed reason category**; free text is kept only in the audit record (DEC-F012-05).
- CON-09 and the flows mock share one copied Power Automate contract. CON-09 follows a `nextLink` only on the configured origin (T-20), holds back above 50% of the platform limit (a setting), and refuses live mode.
- State sits behind ports with in-memory adapters (ADR-003). Durable adapters are DEC-F012-02 for F-011, so P11 durable evidence and P20 are **Open**, not Pass.

## 3. Trace coverage

- **Covered**: FR-001 to FR-019, NFR-001 to NFR-004 and SC-001 to SC-008 each map to a plan section and at least one test (TS-01 to TS-40) in `plan.md` "Requirement-to-design map" and `test-strategy.md`. **Observed** by reading the two tables. The trace script runs after tasks.
- **New tests**: TS-39 (start-up profile and verifier; T-01, T-02, T-21; FR-002, SC-008) and TS-40 (health replies; T-19). TS-03, TS-09, TS-14, TS-15, TS-22, TS-24 and TS-37 are extended.
- **Proved only against stand-ins** (D-Q7): US1 s3, US2 s2 and s8, US3 s1 and SC-008, each tagged `stand-in:<feature>`.
- **Missing**: none in the plan. SC-005 and other sandbox-only evidence is listed for a person.

## 4. Review results

Independent plan review pass 1 (`reviews/plan-review.md`): one blocking finding and the Worth-fixing items. All are addressed (section 6). The review has not been re-run on these changes. The agent did not arrange its own review (A1 rule 11). Constitution check: all 20 principles mapped; **P5, P11 and P20 are Open**; P8 and P13 not applicable with reasons.

## 5. Decisions and open items

**Decided at plan feedback 1 (2026-12-01, product owner as architect, security lead, compliance owner and synthetic-data owner under WVR-001)**:

| ID | Decision |
|---|---|
| DEC-F012-01 | SYS-007 request limit and CON-09 time limit are settings; none invented. Tests use the test-only limits fixture, time limit below the mock's 10-second slow delay. Real values open with the catalogue owner until sandbox mode; SC-005 proved in sandbox by a person |
| DEC-F012-03 | Copied Power Automate interface accepted as the mock's proposed shape for simulated mode |
| DEC-F012-04 | Additive minor pack version `1.1.0`; every existing seed re-derived in the same change, acceptance check that every mock still starts; seeds regenerated again after rebasing |
| DEC-F012-05 | Option (b): fixed reason category in the run history, free text only in the audit record; spec changed (US2 s8, FR-004, SC-008) |
| DEC-F012-06 | Blocking finding, all four parts (a) to (d) |
| Security tests | `npm test -- tests/security` is this feature's security tests; the repository's security scan command stays as F-001 set it |

**Open**:

| ID | Item | Owner | By |
|---|---|---|---|
| DEC-F012-02 | Durable home for run history, items and held-aside items (recommendation: Service Bus queue and dead-letter queue, run history to Azure Monitor workspace) | Architect and compliance owner | F-011 G3 |
| OI-01 | SYS-011 lists `general` in **this** branch (**Observed** earlier: on `chore/sdd-factory-setup`, not on `sdd/F-012`) | Product owner | Before G4 (rebase, then regenerate seeds) |
| OI-02 | Confirm the copied Power Automate interface against vendor documentation | A person | Before sandbox mode; carried to F-036 |

Also listed in `checklists/open-items.md`: the real limit values (catalogue owner) and the `/health/ready` private-network advisory (T-19, security lead at F-011). Assumptions carried from the spec: A-01, A-02, A-03, A-04 and A-08. SC-01 is decided at F-018.

**Proposal for you**: the five discard reason categories (`duplicate-of-another-item`, `source-record-withdrawn`, `source-data-unusable`, `no-longer-needed`, `other`) are the agent's list.

**Gaps in dependencies, stated in the plan and not edited**: F-002 request log identifier; `filterMockRecords` shape; two personas only (F-012 adds one); F-002 fault bodies not in the copied error format.

## 6. Changes since last approval

- **`spec.md` changed (G2 re-approval needed)**: US2 scenario 8, FR-004 and SC-008, for DEC-F012-05. Exact before and after: `checklists/spec-changes.md`. The G2 record (`c8719ebfe1dd`) covers hash `6f912603a308`; the spec is now `c5c7fc6d6cfa`.
- **Blocking finding**: `plan.md` (structure, access design, Constitution Check P6, simplicity), `research.md` R-07, R-08, `threat-model.md` T-01, T-02, T-21, `test-strategy.md` TS-39, `quickstart.md`, `architecture.md` S1, ADR-001.
- **Review "Worth fixing" items**: P5, P11 and P20 marked Open; `nextLink` same-origin rule (contract, CON-09 §3 and §7, T-20, TS-22); TS-09 reads data classes from a fixture catalogue with one case with and one without `general`; last scheduled time named (data model, ADR-004, research R-03, plan); security command recorded; `/health/ready` row (T-19, TS-40); allowed callers named in each 403 (job-control contract, TS-03); alert sink dedupes on `alertId` (data model, plan, TS-09); the contract check is the first task (`test-strategy.md`, plan Commands).
- **Pack**: regenerated; hashes in section 1 are from the current files.
- `docs/architecture/architecture.md`: S1, S2, S4, S5 and the stand-ins note updated.

## 7. Agent self-check

- **Followed**: A1, A4, A6, `prompts/apply-feedback.md` and the plan list in `prompts/author-self-check.md`.
- **Checks — Observed**: `check_gate.py --hash` on every file in section 1.
- **Checks not run**: parsing and linting of the contract files (Spectral and JSON Schema; the command needs approval in this session, so the contract check is the first task, as the reviewer asked); build, test, lint, type check (no code changed at this stage); the independent review re-run; `check_gate.py --feature 012 --gate G2` (not run in this revision).
- **Not written**: no human-owned file. The catalogue, `AGENTS.md`, `governance/` and `prompts/` are untouched. No agent context file was updated.
- **Not committed**: nothing committed or pushed.
- **Injection-suspect**: none.

**Alignment review**:
- **What is built so far**: the frameworks (F-002) and the seeds (F-003).
- **What this adds**: the first runnable hub service, with its start-up refusal in a client profile so a mock identity can never run there.
- **What comes next**: F-004, F-006 and F-008 turn the stand-ins (including the mock-token verifier) into the real parts; F-036 confirms the copied interface and runs the sandbox evidence.
- **Drift from intent**: none found. "Nothing leaves on its own" stays designed in (no outside-send port). Moving free text out of the run history keeps personal content out of a `general` record.
- **Differentiator idea**: a "run history as evidence" view for UST support at F-036 showing NFR-PERF-07 and NFR-PERF-08 timings straight from the run history.

## 8. Recommendation (agent's recommendation, not a decision)

Approve. The feedback decisions are recorded and every design file agrees. In the approval note record: G2 re-approval of `spec.md` (`c5c7fc6d6cfa`), rebase before G4 (OI-01), DEC-F012-02 open to F-011 (P11 durable evidence, P20), and OI-02 carried to F-036. The first task must run the contract check.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/review/plan-feedback-1.md` | Feedback 1 | not recorded |
| `specs/012-background-service-and-scheduled/reviews/plan-review.md` | Pass 1 | not recorded |
| `prompts/apply-feedback.md` | Unversioned | not recorded |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
| `governance/approvals/012-background-service-and-scheduled/G2.yaml` | 2026-12-01 | `c8719ebfe1dd` |

Waiting for human decision on G3.
