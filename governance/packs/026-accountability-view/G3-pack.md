Ready for review

# G3 pack — F-026 Accountability view — prepared by agent for human review

**Approver**: architect. Under WVR-001, the product owner holds the role; under DLG-001 the coordinator agent may act
as product owner delegate for F-026 (as at G2). The security lead and the compliance owner decide the items marked for
them.

**Before you approve**: `check_gate.py --feature 026 --gate G2` reports **GATE CHECK PASSED** (**Observed**, this
session). `spec.md` is unchanged since G2 (`8278dd7878a7`), so no spec re-approval is needed. The agent stopped after
writing this pack and did not start the tasks stage.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/026-accountability-view/plan.md` | `fb930f3122477450f297f08b49f58702fb3e0389ecc5ed37586337d528b05723` |
| `…/research.md` | `67878d88e4c3f4f7e89b37355789776cc5aa77d6684ca06265035e5e2c09c525` |
| `…/data-model.md` | `ce97653dacd301ee14b515928505b535b1428041fbec3ec85968e17f1c5f755b` |
| `…/quickstart.md` | `a5673026af190296e5e90e83553204800fd126d050a464e39ac79f37bdf99b4d` |
| `…/contracts/accountability-bff.openapi.yaml` | `3c128f7aebfff87d719d8f5f198fcc4104536f18fdde53a00be259db7ee8d912` |
| `…/contracts/accountability-screens-ui.md` | `616fd21a998cb8c74421c622efd03f63cab756b4763af65ee3ed484738e7a7d9` |
| `…/contracts/accountability-answer-key.schema.json` | `287e857fbb21693f9b9abfaa49ab5d0354c44dd7239bd2db598ddcbb998fbd83` |
| `…/architecture/ADR-F026-01-accountability-read-doors-worked-out-per-request.md` | `67f48ea292743b6104dc1ea4735e8fa2e37ae336fa65de6e034ead48d74838f9` |
| `…/architecture/ADR-F026-02-one-item-rule-reusing-commitment-rules.md` | `67f6c70e5f2c51a0ad19c1fb54a9a3ec8e9f6dc3472b06da0c2a55963e7d92db` |
| `…/architecture/ADR-F026-03-status-filter-and-board-rules.md` | `16b9e9459844762546d0457424c02844d2f69a5c73dfc31c1f0431a01455366f` |
| `…/architecture/CR-F026-01-pinned-groups-without-a-count.md` | `50f3f0ea3fc60f28b6b6b65a4e95dc41ad619e25e0510d70f6f7ccaeba6d3c65` |
| `…/architecture/CR-F026-02-navigation-accountability-built.md` | `6c8243cb6b66f7960487073ee4da0e34da974ce001c5f405b76204d1910bc9b3` |
| `…/architecture/CR-F026-03-backend-accountability-route-kind.md` | `0f8e5ba286409edea9eea9662b0e139557ec662700ddb3ec6d038456a360f31c` |
| `…/architecture/CR-F026-04-probe-ring-fence-and-served-contract-registries.md` | `a761ad3932d7e27af6b0673128b8a4eeae6dc4249bcbae4570a9fda0687a1ec3` |
| `…/architecture/CR-F026-05-pack-generator-accountability-step.md` | `fed2cdd1e57eef35f245e8f607e8dcd612074c1e1da845508312a45e02cbc245` |
| `…/threat-model.md` (D04) | `8c337d3cd4eb464bcec9a976fbd3dcb5a021bbc303b1dd1e35dd5fffdf945f6a` |
| `…/nfr-verification-plan.md` (D05) | `918c4fa5e443a5cb59b1ef223c5f8c6d9b1ff58adaf9604edfd1d877a03a83fd` |
| `…/test-strategy.md` (D07) | `5d2f08840593006c068651060ecae4a983689aa0d3c889a7c82f84b582d61a22` |
| `…/connector-impact.md` (D11) | `e3ac9f0c6e155a9fb65249c9864544724f8f4324c29cdf95b5376e4a7e715ea5` |
| `…/cost-model.md` (D13) | `0e4d31343abf2d598a64423d90b849b6a021ab14546842a13a8367eececd1596` |
| `…/ring-fencing-residency.md` (D14) | `614f811d9e24f8fe95705ac7b06fec8c32da2b511a7f5f1fffb50d1458044cae` |
| `…/spec.md` (unchanged since G2) | `8278dd7878a79c2f060e85d21839e8cc94871516003077a1f82335f3b92977b2` |
| `…/checklists/requirements.md` (unchanged since G2) | `0723002795f70dad37b81a47e3a85517074fafee4f95d66deec6a517169ea72e` |
| `docs/architecture/architecture.md` (proposed change: new §20) | `b76072a79d506995c96cafaeb186a738bb7e10edd301f66b3da2152fc398cd11` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). This pack itself is not hashed. D10 is
architecture §20. D12 is not produced: the spec's profiling flag is No (Q3 A, accepted at G2).

## 2. Summary

- **Doors.** One contract with three read operations (`listAccountabilityItems`, `getAccountabilityBoard`,
  `listAccountabilityOwners`) in the backend-for-frontend, reading issues, commitments and risks as the signed-in user
  through F-006 and working everything out per request (ADR-F026-01). No write operation; any other method is 404 with
  no store call. No new package, table, connector operation, mock rule, service identity, Graph scope or cost.
- **One item rule.** Commitments use F-021's `packages/commitment-rules`; risks are open unless closed; issues are open
  unless their stored status is `closed`, in a one-function file F-022 replaces (ADR-F026-02).
- **The four G2 points**, decided as one status filter applied to both layouts (ADR-F026-03, **DEC-F026-01**):
  - `all-open` (default), `open`, `in-progress`, `overdue`, `due-soon`, `closed`, `all`;
  - Closed column empty under the default, with "Include closed items";
  - Cancelled only in the owner list with closed items;
  - "Show as table" and "Show all" open the board's table, where `column` overrides `status`.
- **Privacy.** No number in owner headings or in the "Overdue" and "Due soon" sub-headings. F-021's `PinnedGroups` gains
  a no-count option (CR-F026-01).
- **Filters.** Stakeholder (person or organisation, by F-014's roll-up), role (F-023's `withRole`), owner, status. A
  hidden or unknown value is dropped, counted in `droppedFilters`, and never named.
- **Pack 2.17.0.** 22 `ACV-*` cases (6 issues, 10 commitments, 6 risks) and the accountability answer key, by script.
  S1 `PACK-PER-3008`, S2 `PACK-PER-3007`, S3 `PACK-PER-3040`. No seeded user added.
- **Five change requests** on merged features (F-021, F-010, backend routing, F-043/F-006/F-013 registries, F-048).

## 3. Trace coverage

- **Covered.** FR-001 to FR-020, NFR-001 to NFR-003 and SC-001 to SC-010 each map to a plan component and at least one
  TS row (`plan.md` "Requirement-to-design map"; `test-strategy.md` TS-01 to TS-24).
- **Partly here, rest later (stated, not deferred silently)**: SC-007 and NFR-001's 95% measure (quick checks here; the
  end-to-end pass under WVR-PERF-01, approved); sandbox evidence for access rules (a person, `quickstart.md` §4).

## 4. Review results

- **No independent E-review has run on the plan yet.** No E02 (architecture), E03 (security) or E09 verdict exists for
  this stage, so there are no Critical or High findings to report. The builder does not arrange its own review (A1
  rule 11); the reviewer is a person's or the coordinator's call.
- **Constitution Check** (`plan.md`): all 21 principles are listed with their gate controls. These are **open, not
  passed**:
  - P5: the OpenAPI file was not machine-parsed in this session; TS-01 is the first task.
  - P7: the D14 confirmation (OI-F026-01).
  - P8: REG-003 applicability (OI-F026-02) and the E09 provision (OI-F026-03).
  - P12: the 95% measure, which runs in the end-to-end pass under WVR-PERF-01.

  No breach, and no new waiver.

## 5. Assumptions and open questions (with owners)

The decisions below are the agent's proposals, each with an owner.

| ID | Decision | Owner | Recommended |
|---|---|---|---|
| DEC-F026-01 | Status filter and board rules (G2 points 1 to 4) | product owner | Accept as in ADR-F026-03 |
| DEC-F026-02 | Approve CR-F026-01 to CR-F026-04 | product owner; security lead (CR-F026-04); architect (CR-F026-03) | Accept |
| DEC-F026-03 | Pack 2.17.0, S1, S2, S3, case table (data-model §11), CR-F026-05 | synthetic-data owner | Accept |
| DEC-F026-04 | Order detail (owner name, "No owner" last, due date, title) | product owner | Accept |
| DEC-F026-05 | Message wording (UI-07) | product owner | Accept |
| DEC-F026-06 | Filter value rules (`stakeholderKind` required; hidden or unknown dropped; `column` only with `arrange=column`) | product owner; security lead | Accept |

Open items with owners and gates: OI-F026-01 to OI-F026-07 (`plan.md` "Decisions and waivers").

Assumptions carried (labelled in the files):
- Named test cases are outside the reconciled population (**Inferred**, research R-14), so `npm run reconcile` must
  still pass (TS-16).
- An item with no responsible person goes in a last "No owner" group (**Proposal**, DEC-F026-04).
- The pack version is 2.17.0, or the next free minor at merge.

## 6. Changes since last approval

None. This is the first G3 for F-026. `spec.md` is unchanged since G2.

## 7. Agent self-check

### Checks run in this session

| Check | Result |
|---|---|
| `check_gate.py --feature 026 --gate G2` | PASSED (**Observed**) |
| `jq empty contracts/accountability-answer-key.schema.json` | parses (**Observed**) |
| OpenAPI parse with `$ref`s | **not run** (node and python need approval in this session); TS-01 |
| build, test, lint, type check, security scan | **not run**: plan stage, no code changed |

### Rules followed and stop events

- The author self-check plan list (`prompts/author-self-check.md`) was run, and what it found was fixed: source
  hashes were added to every document, and the threat model's repeat-request test was corrected.
- No human-owned file was edited. No stop event.
- `setup-plan.sh` could not be run (permission); the plan template was applied by hand to `plan.md`.
- The agent-context update step was skipped: `AGENTS.md` and `CLAUDE.md` are human-owned.
- The spec's A-01 row counts (260 issues, 176 commitments, 118 risks) were text-search row counts; distinct records in
  pack 2.16.0 are 132, 98 and 59 (**Observed** with `jq`), as the plan states.
- INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

The agent recommends:
1. running `/speckit.checklist` and an independent plan review (E02, E03);
2. accepting DEC-F026-01 to DEC-F026-06 as proposed;
3. approving G3 once the review reports no Critical or High finding.

The open items in section 4 stay open after G3, each with its owner and gate.

Waiting for human decision on G3.
