Ready for review

# G3 pack — F-023 Risk and escalation register — prepared by agent for human review

Approver: architect (held by the product owner under WVR-001; delegated to the coordinator agent under DLG-001). The
security lead and the compliance owner decide the items marked for them. Approving G3 also re-approves the changed
`spec.md` (section 6). This is the pack after **plan feedback 1 and 2**.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/023-risk-and-escalation-register/spec.md` (changed by SCH-01; G2 re-approval) | `48f3da5ac64c1ec3d795beca64939e97c0f781f9389f71fa8d361f36a2dca3d2` |
| `…/plan.md` | `ab5ed8cb51ea1772ca6a42240a884e1572f98fb7461b53bc799290ed11cb6538` |
| `…/research.md` | `4465bbf4f74b61e1abb779a14ae53d65284360f3184e7f87fe7b1009346e59ff` |
| `…/data-model.md` | `38f16d8853993d2cbd20d32acccc890761e9e9b930693297ce88d85e23e276af` |
| `…/quickstart.md` | `209ca1ff01296e5f58e2c68c50a52c244788f0304f7cd089a7989f47987f8a99` |
| `…/contracts/risk-bff.openapi.yaml` | `e24640e6265a87a263b24bbef2394731eff7390ac2d1c66f7db96396d6928dae` |
| `…/contracts/risk-settings.schema.json` | `c1d760612ac5886bcb4803fce762ed458766667612772c44cbc56cd774e20e75` |
| `…/contracts/escalation-event.md` | `4159ae5aa983c51b9cf707bf26da8a07d568fa704e2111de3de0c30e0252bffb` |
| `…/contracts/risk-screens-ui.md` | `076524ba876858c5c28ad31c4eaa50b949e0ba4fd2b119cd3d0b9114a5bb44ef` |
| `…/contracts/risk-answer-key.schema.json` | `32fe5b145956020cbcccefc76d2db629cf0162bde66ef8efbd616954470c0912` |
| `…/architecture/ADR-F023-01-risk-doors-over-f006.md` | `ee85ba2ae01d25b2749ea8e3f94f9226bbecfb7586c8453daec782d319a53a1e` |
| `…/architecture/ADR-F023-02-escalated-to-is-a-level.md` | `9442488c180c654a24c8097b7dea221543130539d36812c05717227ac68a7292` |
| `…/architecture/ADR-F023-03-escalation-history-table.md` | `e83eb3e2ec75e7e1c94125a5ec9d6ef28568e084f0c2ac80630facda72d65d0c` |
| `…/architecture/ADR-F023-04-escalation-as-one-change-set-with-its-event.md` | `1ae0eb95fc22ba09efacc7660a84184e69dffc8e2a460908d1907f0859451301` |
| `…/architecture/ADR-F023-05-risk-relations-table.md` | `b77203ced5cb3185939e355c3ab2abe8cc2643f8ed7bb48b01561bc5259fe160` |
| `…/architecture/CR-F023-01-record-store-risk-escalation-tables.md` | `7fc4debcfc480fce4bcf83925c1ab9fc1c2e1a5ca353f97d0cad87c28809026d` |
| `…/architecture/CR-F023-02-access-model-escalation-grant-and-new-tables.md` | `bb47db2b909baf02a16665c9125bf806ecbc0d50afe1d78fffe7ad2d35d1e4f0` |
| `…/architecture/CR-F023-03-register-open-risks-filter.md` | `6a4a5e80cd3a59a9c5ad9a7af608a383bfeab0c381a434f763dcf559360a81dd` |
| `…/architecture/CR-F023-04-navigation-risks-built.md` | `65282f6fef0e1ed68189d9c8999eb3803743281111896985fd73267e8c032bc1` |
| `…/architecture/CR-F023-05-register-category-list-leaves-out-risk-categories.md` | `c41cf7c6c4919e311b5ce0e6401dca3fd598f45aaf0f4764696ff50d1afb8314` |
| `…/threat-model.md` (D04) | `a716eb8324b752f746d842cf2a529b65f3a05cfc39acf9f8937a5868aea8d924` |
| `…/nfr-verification-plan.md` (D05) | `8856b50ea495f3ec36f3aad99c62c4ddbd597ab1902a25ab12cd2118a6be6295` |
| `…/test-strategy.md` (D07) | `307e50241a1fb9727b300664177612a299c6f27f4c89e780b24b0d05ee3f6e28` |
| `…/connector-impact.md` (D11) | `8f5648952b7f521cb518d70925b5d64ee6a53147a9b97068c97af799253c1440` |
| `…/privacy-assessment.md` (D12) | `7f11b868a1d41e7d4d7466e440d9c0d1110a25a6126f5c778fe134d8463a7e4a` |
| `…/cost-model.md` (D13) | `6bfa853b47a5a207b76ef1dbd5570624b5bfdf5a89a64ba61e1246fbc1cf71a2` |
| `…/ring-fencing-residency.md` (D14) | `509870b675dd1e65a80ad9256ffe95d785d7599537d4e44ddb436f3b9e04d2d1` |
| `…/checklists/spec-changes.md` | `657919507e1b4f1705c47d23a98769698bd15636226ca281cd0c4c7b2e9a8725` |
| `…/checklists/requirements.md` | `5eaf9dc330f2385feaa4e8b0221fa6ea1b6de8e834125c6c49e544f436d6708f` |
| `…/checklists/open-items.md` | `c0212ce240653583a2aa5c46d1db998c596dd8d4cd180095ab91069bd4cf982e` |
| `…/review/impact.md` | `135c676f7bbbf99274a1281114c72c1347385e1508947561cf4c43758ac75b71` |
| `docs/architecture/architecture.md` (proposed change: new §15) | `6a64c40d9c8de8f21ef8753a618edae8650018ed539b9dcf9af5b4623618035b` |

Hashes from `shasum -a 256` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary

- **Risk doors.** One contract, 19 operations (6 read, 13 write) in the backend-for-frontend (ADR-F023-01). No new
  package, service, scope or cost.
- **Rating and bands.** The record store works out the rating (RS-20); band and colour level come from one setting,
  `risks.matrix`. With no matrix row the screens say it is not set up and show no band.
- **Escalation.** `escalatedTo` becomes a level. Flag, history row and event row are one all-or-nothing change set on
  the risk's version (ADR-F023-02 to -04). Only the owner or an S&E Lead escalates or clears.
- **Links and relations.** F-006 `edit` on the risk alone; an end door acts only on a row of that risk.
- **Screens.** Composed from the shared parts of `design/design-system.md`, which arrives with the base merge before
  the tasks are approved.
- **Five change requests** on merged features: F-005, F-006, F-014 (two) and F-010.

### What changed for the feedback

| Item | Where |
|---|---|
| B1 link and relation rights | contract (four doors), `plan.md` "Access design", TS-18, TS-19 |
| B2 id binding | contract, threat T-21, TS-18, TS-19 |
| B3 title search | R-11, contract `Keyword`, budgets recounted, TS-11 |
| B4 role filter | R-11, `complete: false`, M-14, budgets, TS-20 |
| B5 clearing note | `plan.md`, R-05, ADR-F023-03, OI-F023-10 (sandbox), TS-22 |
| B6 no matrix | `RiskSettingsView.matrix` nullable, M-20, TS-06 |
| CR completions; RS-08; clear empties the flag fields; escalate check order; views match | CR-F023-01, -02; TS-05; `data-model.md`; contract; TS-12, TS-14 |
| False history or event row | threat T-22, `escalation-event.md`, OI-F023-05 |
| Speed (WVR-PERF-01) | "Complexity Tracking", DEC-F023-13, D05, TS-29 |
| Design foundation | `plan.md` "Screens and the design foundation", `risk-screens-ui.md`, TS-28, TS-39 |
| Review "worth fixing": risk categories, probe sweep, `RISK_SURFACES`, form and pickers | CR-F023-05, TS-03, TS-04, `risk-screens-ui.md` |

**Added by the agent's own check (not asked by the feedback; please confirm):**

- an archived risk takes no further change (`risk_archived`, M-22; with DEC-F023-04);
- messages M-21 to M-26, and new words for M-03 and M-14, so every refusal has one (DEC-F023-06);
- the six read doors name their access-probe door, as F-014's do;
- two sandbox items, OI-F023-10 (note column security, from B5) and OI-F023-11 (store roles for links, from B1).

## 3. Trace coverage

- **Covered**: FR-001 to FR-031, NFR-001 to NFR-003 and SC-001 to SC-011 each map to a plan component and at least one
  test (TS-01 to TS-39), in `plan.md` "Requirement-to-design map". **Observed** by reading the tables.
- `check_traceability.py --feature 023` reports FAILED only because `tasks.md` does not exist yet (expected at plan
  stage).
- **Carried**: 200 users, year-3 volumes and lists beyond 1,000 risks to F-036; the 95% speed measure over many loads to
  the end-to-end pass (WVR-PERF-01); notification delivery to F-032.

## 4. Checks run (this session)

| Check | Result |
|---|---|
| `check_gate.py --feature 023 --gate G2` | **FAILED: STALE**, `spec.md` changed after approval (**Observed**). Expected: SCH-01, accepted by DEC-F023-08; approving G3 re-approves it |
| `check_gate.py --baseline` | PASSED (**Observed**) |
| `check_residency.py` | PASSED: 0 region problems; 12 unrecorded locations, none added by F-023 (**Observed**) |
| `check_graph_scopes.py` | PASSED: 0 problems (**Observed**) |
| `check_traceability.py --feature 023` | FAILED: `tasks.md` missing (**Observed**) |
| Contract machine parse with `$ref`s | **not run**: not permitted in this session. Counted by text search (**Observed**): 19 operations, 6 read doors, each with an access-probe door. **TS-01 is the first task** (P5 Open) |
| JSON schemas (`risk-settings`, `risk-answer-key`) | parse OK (`jq empty`, **Observed**) |
| build, test, lint, type check, security scan | not run (no code changed at plan stage) |
| Independent review of this revision | not run; the agent does not arrange its own review (A1 rule 11) |

## 5. Decisions and open items

**Already decided** (plan feedback 1; coordinator under DLG-001; the owner reviews delegated decisions before any push):
DEC-F023-01, -02 (interim; security lead at G5), -05, -07, -08. DEC-F023-13 is the owner's standing rule.

| ID | For you | Owner | By |
|---|---|---|---|
| DEC-F023-14 | Approve CR-F023-05 | product owner | G3 |
| DEC-F023-03, -04, -09 to -12 | Owner rule, one archive action, required fields, the 16 names, no reopen, order and cap: as proposed | product owner | G3 |
| DEC-F023-06 | Message wording | product owner | G3 |
| OI-F023-03 | D14: interim default as F-051's; **not recorded as confirmed** | compliance owner; security lead | before G7 at the latest (Proposal) |
| OI-F023-06 | E09: check the plan's provision now, the pack text at G5 | reviewer | G3, G5 |
| OI-F023-09 | Merge the base, with F-051, into this branch | coordinator | before tasks are approved |
| OI-F023-01, -04, -10 | Rating in a change set; profiling; note column security | as `plan.md` | before G5 |
| OI-F023-02, -11 | Store roles | architect; security lead | first sandbox run |
| OI-F023-05, -07, -08 | F-032 duties; glossary terms; client matrix | as `plan.md` | as `plan.md` |

Options for each open item: `specs/023-risk-and-escalation-register/checklists/open-items.md`.

**Not in this checkout**: the WVR-PERF-01 file, F-051's D14 interim default and `design/design-system.md`. Each is
named from the feedback, and none of their text is restated.

## 6. Changes to `spec.md` since G2

SCH-01 only: the records seed holds **18** existing placeholder risks (36 rows, two per risk), not 36, so the pack
total is **59**, not 77. New-risk counts (25 + 16 = 41; 3 escalated) are unchanged. Details:
`checklists/spec-changes.md`.

## 7. Agent self-check

- All 20 constitution principles are mapped to gate controls in `plan.md`. **Open or waived**, not marked passed: P5,
  P7's D14 confirmation, P8's profiling confirmation, P12's 95% measure (WVR-PERF-01).
- `docs/architecture/architecture.md` §15 has six text sequences with failure paths; S6 (links and relations) is new.
- No human-owned file edited. The agent-context update step was skipped, as `AGENTS.md` requires.
- No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

1. Decide DEC-F023-03, -04, -06, -09 to -12 and -14 (recommended: as proposed).
2. Approve G3, which also re-approves the changed `spec.md`.
3. Merge the base, with F-051, before the tasks stage is approved; the tasks stage keeps TS-01 first and one CR per
   task.

## Sources used

As `plan.md` "Sources used".

Waiting for human decision on G3.
