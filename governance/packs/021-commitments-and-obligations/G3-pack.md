Ready for review

# G3 pack — F-021 Commitments and obligations — prepared by agent for human review

**Approver**: architect. Under WVR-001, the product owner holds the role. The security lead and the compliance owner
decide the items marked for them. Approving G3 also re-approves the changed `spec.md` (section 6).

**Before you approve**: `check_gate.py --feature 021 --gate G2` reports **STALE**. `spec.md` changed after G2
because the G2 record asked the plan stage to apply its conditions 1 to 5 (SCH-01 to SCH-07). The agent stopped after
writing this pack and did not start the tasks stage.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/021-commitments-and-obligations/spec.md` (changed by SCH-01 to SCH-07; G2 re-approval) | `636ae0a1bd67a57d0568c089a7caea900c28be1ec78e2e8ddc9737b6e90e5f62` |
| `…/plan.md` | `178486b1dc15d0db877fbf8260a1a6afc8b7086b733cda5b56d05e4ff73ea1b7` |
| `…/research.md` | `41faaff6e28c2c45bdf20ecda67e8828485f54288bd0cba0d92fad96363eb796` |
| `…/data-model.md` | `ef2a9e8b4f0e6629b786364e12e1104d19ad06099488467e50fcfbf2cc2e94cc` |
| `…/quickstart.md` | `88323db3ec52e3d2ec83ddfc3daf4eee87f8395f2883ebd246ccd4288dc15cda` |
| `…/contracts/commitment-bff.openapi.yaml` | `257e620a2e1ea228bcde8c71a26558b313ad782b6f33e238b0003df157d0a6a7` |
| `…/contracts/commitment-reminders.md` | `f6c90c58ce8051aea318be54f229844104676052c1ca543bb825dccdbf0155d7` |
| `…/contracts/reminder-schedule.schema.json` | `cd17f25ed3d972f85c874aee0be95191ece7e450e63b3f455af7bdb857459cd1` |
| `…/contracts/commitment-screens-ui.md` | `89fef9685192c2c4bac4ec0cc93e61e439ee7ffcd4e39b2ee18c1e4934f23570` |
| `…/contracts/commitment-answer-key.schema.json` | `843a57c1b724760c0a6dfc6d714a2f0cbdb968f3e5c77511a07e5dd0f1ace891` |
| `…/architecture/ADR-F021-01-commitment-doors-over-f006.md` | `17c7ef25ad97d82942ec2265d0c160731606330e3df0e96201e26d66839b537e` |
| `…/architecture/ADR-F021-02-commitment-history-table.md` | `b541c61f5e0786b11fa9f51a17b305262d482c931dd9fa32a2d9ca08d1d2652b` |
| `…/architecture/ADR-F021-03-commitment-rules-package-and-reminders-worked-out.md` | `21d4715109c39d53dc6e71fad1aa1e518fb14f93d456b3ebbd51fbb1b0c9103f` |
| `…/architecture/ADR-F021-04-reminder-read-by-a-listed-service-use.md` | `5d03ff3a4b29e37fcc4fd3d59fd09329fe21c8c64ff90adbd92f1b244755523f` |
| `…/architecture/ADR-F021-05-consulted-and-informed-through-internal-person.md` | `5e840aea605a97ecf805336b0278cd51bac8b79ea6f771331e60a361340131c0` |
| `…/architecture/ADR-F021-06-removal-kinds-and-restore-for-commitments.md` | `756b5493380587b33cd2d6e0376a43fa8b8f625a48eb33548114f9bf46760181` |
| `…/architecture/ADR-F021-07-reminder-schedule-as-json-setting.md` | `8f93add3ba75a83bad4f5474b0906ba2d877f3d927b78901960f787f59fe8177` |
| `…/architecture/CR-F021-01-record-store-commitment-fields-history-and-restore.md` | `760bc48cf2354a379910850a091433968cf616872209ebd1085d4990e118a01d` |
| `…/architecture/CR-F021-02-access-model-commitment-removal-history-class-and-schedule-validator.md` | `61d0383b1cbab2ad08a8d1ab6bc0afaadfe376503e126c210f72ad99eba17c1b` |
| `…/architecture/CR-F021-03-register-commitments-list-tab-and-next-steps.md` | `90aec2cc788e6ea21d7d380d69647d9207fb0e26a0e0c983f0e9429d546b68d1` |
| `…/architecture/CR-F021-04-navigation-commitments-built.md` | `a96556254a810dad7facd50f0e5e008ebb7261ed8b63e2910ab2c5295fb8be62` |
| `…/architecture/CR-F021-05-home-hero-commitment-count.md` | `aef466d0db6ce0f147ae4ba5b5f7ed322d4e6164cb263d03719cf4fce948c0bf` |
| `…/architecture/CR-F021-06-background-commitment-reminders-check.md` | `5e23e43b8f6dc5775d8a92b878b57ff40ba81afc60d7d4aa9254a7d8872345d0` |
| `…/architecture/CR-F021-07-backend-commitment-routes-and-body-limit.md` | `326a979454dc319709af90b3f7fff63ebb6b1590fb9fe822e8798c45b9ab7a29` |
| `…/architecture/CR-F021-08-shared-owner-rule.md` | `b77654a55317e3ec4d70adb09cb8a29fe303aca30a4fc3f5211f76c1fa4a2d95` |
| `…/architecture/CR-F021-09-next-steps-quick-link-target.md` | `fcc012494191bb288ba0b2049f132ef6fe777cb9f2f1b7fa80f9f49f02264765` |
| `…/architecture/CR-F021-10-pack-status-word-and-overdue-reconciliation.md` | `62f094d809ec5019420e0b586c17505e0d319c19ac937e87a526ceb08b606787` |
| `…/threat-model.md` (D04) | `969d3eb653c3786db9464d021d4a871a06ee19705a021bd5d50df87719baa84d` |
| `…/nfr-verification-plan.md` (D05) | `fd1084837b31acdd901e81f119cbde486d24037d6b5b5a840538fbf76f08cf71` |
| `…/test-strategy.md` (D07) | `99d738c6ce4afb44cb1f181fbd793b83dbf8c16282b27cb7f5f2d3ca9f93fd03` |
| `…/connector-impact.md` (D11) | `fce4339acb37f7dbf8f6d010158cbfcabdf19d9112ecbe1a61b223505936d640` |
| `…/privacy-assessment.md` (D12) | `d80dbe413659305cb2a58c33221f0e7604d5f20c147010ccaf7c746dbc8983b8` |
| `…/cost-model.md` (D13) | `f82ad714957c1e64769625074ee175a834c2071196ce7c4380fa892732b0ccb2` |
| `…/ring-fencing-residency.md` (D14) | `8ec8bca27d485f44af008be35382ed7c5fc1da608e52fd26b76e0315d5ee60ae` |
| `…/checklists/spec-changes.md` | `623bfc95fa747603d7046562307cc762835e2f319781d5c233ecac363d55439c` |
| `…/checklists/open-items.md` | `de408636de972c29c13d2c526401c6856bd2c5025e8cdc2ef46632c56909440c` |
| `…/checklists/requirements.md` (unchanged since G2) | `e919a32762892b1b8cfbfd8e61616804c6a48e345f4a45144f746c571a466af0` |
| `docs/architecture/architecture.md` (proposed change: new §18) | `a3e284a72e329c7834d97f89b7b2807bd32e420af95be13b2b63d9d66988d031` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). This pack itself is not hashed.

## 2. Summary

- **Doors.** One contract with 15 operations (5 read, 10 write) in the backend-for-frontend over F-006 (ADR-F021-01).
  No new package, external service, Graph scope or cost.
- **One rules package.** `packages/commitment-rules` defines today in Canberra, open, overdue, due soon, this week,
  the board column and the reminders due on a day. Later features use it as their overdue rule (FR-012).
- **Status and history.**
  - Statuses are Open, In progress, Done and Cancelled. Overdue is worked out from the due date, never stored.
  - Done needs a closure note and Cancelled needs a reason.
  - A new history table keeps notes through a reopen.
  - Soft delete, archive and restore follow F-016's pattern.
- **Reminders.**
  - The schedule is a JSON setting, defaulting to FS 5.4.
  - The answer sends nothing.
  - For a commitment above General, a reminder carries the reference, link and kind only (G2 condition 1).
  - Reading it with no user present needs a catalogue listing: **DEC-F021-01, Open**.
- **Screens.** List with pinned groups, board with a keyboard "Move to…" menu, record page, form and dialogs, removed
  list, Home card and hero count. F-021 also fills F-016's and F-014's places. Three new shared web parts are added.
- **Pack 2.15.0.** It adds 64 named commitments and 20 refusal and schedule cases. Ten change requests touch merged
  features.

## 3. Trace coverage

- **Covered.** FR-001 to FR-036, NFR-001 to NFR-003 and SC-001 to SC-011 each map to a plan component and at least
  one test (TS-01 to TS-38) in `plan.md` "Requirement-to-design map". **Observed** by reading the tables.
- **Not satisfied, by decision.** FR-016's background read is not built until DEC-F021-01 is decided (TS-18
  blocked). It is not marked as met.
- **Carried to later features:**
  - reminder delivery, mute and the 5-minute target go to F-032 (OI-F021-07);
  - 200 users, 3,000 commitments and the 95% speed measure go to F-036 and the end-to-end pass (WVR-PERF-01).
- `check_traceability.py --feature 021` reports FAILED only because `tasks.md` does not exist yet, which is expected
  at plan stage.

## 4. Review results

- No independent E-review of this plan has run. The agent does not arrange its own review (A1 rule 11).
- The spec-stage review (`reviews/spec-review.md`, pass 1) had 0 blocking findings. Its "worth fixing" items are
  handled as follows:

| Spec review item | How it is handled |
|---|---|
| FR-031 → FR-032 | SCH-02 |
| Restricted reminder content | SCH-03 and SCH-04 |
| F-032 hand-off | OI-F021-10 |
| Cancelled on no board column, and P-05 | Confirmed at G2 |
| Item 12 count | SCH-06 |

- Threat model: T-01 to T-29 (STRIDE) and LINDDUN flows F1 to F5. Each threat has a control and a test.

## 5. Decisions and open items

| ID | For you | Owner | By |
|---|---|---|---|
| **DEC-F021-01** | List a second, read-only CON-08 service use for the reminder answer (option A, recommended), or choose B or C. The catalogue is human-owned; proposed wording is in `connector-impact.md` | architect (catalogue owner); security lead | before G4 |
| DEC-F021-02, -03, -04, -06, -15 | Approve CR-F021-01 to CR-F021-10 | architect; product owner; security lead | G3 |
| DEC-F021-05 | Navigation title "Commitments" | product owner | G3 |
| DEC-F021-07 to -11, -14 | Owner rule, cancel reason, reopen, order and limits, pack, wording: as proposed | product owner; architect | G3 |
| DEC-F021-12 | Re-approve `spec.md` as changed | product owner | G3 |
| OI-F021-04 | D14: interim default, **not recorded as confirmed** | compliance owner; security lead | before G7 at the latest (**Proposal**) |
| OI-F021-05 | Not profiling; history as evidence | compliance owner | before G5 |
| OI-F021-08 | E09: the provision is checkable now; the pack text is checked at G5 | reviewer | G3, G5 |
| OI-F021-01, -02, -03, -06 | Sandbox store roles and column security | architect; security lead | sandbox, before G5 |
| OI-F021-07, -09, -10 | F-032 duties, glossary, `features.yml` | as `plan.md` | as `plan.md` |

Options and recommendations for each item are in `checklists/open-items.md`. DEC-F021-13 (speed, WVR-PERF-01) is the
owner's standing rule. Its waiver file is a draft marked "Needs input", so it is not recorded as approved.

## 6. Changes to `spec.md` since G2

The G2 record hash of the spec is `9c3694f2d906`. Details: `checklists/spec-changes.md`.

| Change | What it does | G2 condition |
|---|---|---|
| SCH-01 | Q1 to Q5 marked confirmed | 4 |
| SCH-02 | FR-031 → FR-032 in Story 8 | 2 |
| SCH-03 | Reminders above General carry reference, link and kind only; recipients as user references only (FR-015, Story 4 scenario 11, SC-003, data table) | 1 |
| SCH-04 | Pack cases `COM-REM-SENSITIVE` and `COM-REM-RESTRICTED` (64 named cases) | 1 |
| SCH-05 | A-01 count corrected: the seed holds **34** commitment rows, not 48 (**Observed**) | — |
| SCH-06 | FR-032 item 12 = 20 cases | 3 |
| SCH-07 | F-032 hand-off note | 5 |

## 7. Agent self-check

- **Constitution.** All 21 principles of constitution 1.6.0 are mapped to gate controls in `plan.md`. These are
  **open or waived**, not passed:
  - P5: the first task;
  - P6: the reminder read (DEC-F021-01);
  - P7: D14 confirmation;
  - P8: profiling;
  - P12: the 95% measure.
- **Architecture.** `docs/architecture/architecture.md` §18 adds seven text sequences, each with its failure path.
- **Checks run in this session (Observed):**

| Check | Result |
|---|---|
| `check_gate.py --gate G2` | PASSED before the plan began |
| `check_gate.py --feature 021 --gate G2` | STALE after SCH-01 to SCH-07, as expected |
| `check_gate.py --baseline` | PASSED |
| `check_residency.py` | PASSED: 0 region problems; 12 unrecorded locations, none added by F-021 |
| `check_graph_scopes.py` | PASSED |
| `check_traceability.py --feature 021` | FAILED: `tasks.md` missing |
| JSON schemas | parse OK (`jq empty`) |
| OpenAPI | **not machine-parsed** (parser run not permitted). Text count: 15 operations, 5 read doors, each with an access-probe door |
| build, test, lint, type check, security scan | not run; no code changed |

- **Delegation (G09).** Three read-only survey agents and three writing forks drafted the supporting documents:
  - UI contract, test strategy, NFR plan and quickstart;
  - threat model, D11, D12, D13 and D14;
  - ADRs, CRs and the small contracts.

  The agent verified their key claims against the files: the seed counts, the pack version, the CON-08 `acts_as`,
  `decide-action.ts`, `mapping.ts` and `person.hubUser`. It fixed the inconsistencies they reported: the Next-steps
  route, the DEC-F021-14 reference, the board status wording, the history value mapping and the masked field names.
- **Human-owned files.** None edited. `setup-plan.sh` needed approval that was not available, so the template step was
  done by hand. The agent-context update was skipped.
- No stop events other than the expected G2 STALE. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

1. Run `/speckit.checklist`.
2. Decide **DEC-F021-01** before the tasks are approved (recommended: option A, with the security lead).
3. Decide DEC-F021-02 to -12, -14 and -15 (recommended: as proposed).
4. Approve G3. This also re-approves the changed `spec.md`.

## Sources used

As `plan.md` "Sources used".

Waiting for human decision on G3.
