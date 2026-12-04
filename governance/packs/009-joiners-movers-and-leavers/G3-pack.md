# G3 pack — 009-joiners-movers-and-leavers — prepared by agent for human review (resubmission 1)

**Ready for review.** Plan feedback 1 (product owner, also security lead and architect under WVR-001,
2026-12-04) is applied in full: the three blocking findings and the seven "worth fixing" items. One item the
feedback asked for could not be done in this session: the node parse of the contracts was refused by the session's
permission settings (section 7). The checklist stage is skipped by product-owner decision (speed-up D,
2026-12-03).

## 1. What you are approving (files and their hashes)

Hashes are from `shasum -a 256`, taken in this session after the last edit.

| File | SHA-256 |
|---|---|
| `specs/009-joiners-movers-and-leavers/plan.md` | `46a531946b714e88f9e60f8f6da494066a52bd544c2063113a19ffe910f1a210` |
| `specs/009-joiners-movers-and-leavers/research.md` | `7d9547eec3221009e5f25b149f13ccfe93f2eadcfe7ce7128ed7af6098c0bacb` |
| `specs/009-joiners-movers-and-leavers/data-model.md` | `f2210ab560e664d964ebcd62e9d8cc869604506a72617cc6f2eb42cd69b795e6` |
| `specs/009-joiners-movers-and-leavers/quickstart.md` | `e3d597861779f7d9d0edbab9e2db11389fbd0e9862c326496ca4de4db00ee213` |
| `specs/009-joiners-movers-and-leavers/threat-model.md` | `e2fec1435fae8bc8309c669ce09e12972f5ed25835ea9c00ee425c1c8c14ca23` |
| `specs/009-joiners-movers-and-leavers/privacy-assessment.md` | `e06b05658651fa063ebce94ea986c2412c5bc087d3020ab2f21b7a3f0c6c2217` |
| `specs/009-joiners-movers-and-leavers/ring-fencing-residency.md` | `beb6a41a496ddf2e0bab22fc40c6987ca53e8683202e0ebcfa9eb05c1f39fb95` |
| `specs/009-joiners-movers-and-leavers/cost-model.md` | `37f29a4607fa11b1e5130a387929c381905a0828707000c8dbe3da3986423a50` |
| `specs/009-joiners-movers-and-leavers/test-strategy.md` | `3922bd57392d8bcb0d614365cd49e70b378c2be5d947a2dfdcbc59fbb4dbe852` |
| `specs/009-joiners-movers-and-leavers/nfr-verification-plan.md` | `1ae743cc9e0ce73ca39aeeaed9f07473c633c1bf5d7463ef940bb51cbcdcef09` |
| `specs/009-joiners-movers-and-leavers/connector-specification-con-01-f009.md` | `3c479e3e272a33d763d5b47b9cdb5bdaa7c463ed08992eb9f1691a9f6e9dc068` |
| `specs/009-joiners-movers-and-leavers/mock-specification-identity-f009.md` | `c06ae141d641962dd1e8b11b7647aad122a2650aef154e4b5cf20a928ed3387f` |
| `contracts/identity-mock-directory-changes.openapi.yaml` | `6e2bddb7ea229f744efd251097bc2b7a66e8f99f5f1301ac85a8a5fa5227013f` |
| `contracts/bff-access-change.openapi.yaml` | `26f5c20d14a9285e7b3ea57d374a9321e0dedf64ba185ebe79bb527a3094f488` |
| `contracts/bff-job-control-relay.openapi.yaml` (new) | `1c65fd6576db5df118f669dafe4456a954506a56014bb72b73b077251fceb925` |
| `contracts/environment-profile-directory-pickup.schema.json` | `db30e245b27487ee97a349286dbefb68939120269bfd55a910e4da32f5484e7a` |
| `contracts/directory-change-records.schema.json` | `0121ebf5ce4595e627095e3bb1796037694d8bcd8a55a28d8ea16c6af3549b84` |
| `contracts/access-change-answer-key.schema.json` | `a8c0bc70559e02ae29bbe9c2b9d434e60151f0b2f91dac7c2bbe9826bda203ca` |
| `contracts/directory-access-port.md` | `629fd6136bd99c320197a03b8f9c3b1a3b6548c681624e12bb2e6f71a1551419` |
| `architecture/ADR-001-confirmed-groups-from-a-membership-record.md` | `60b31720624f96b89b39ff6321262dd75e6d75cebb12c117202445c2300f1634` |
| `architecture/ADR-002-pickup-in-the-backend-process.md` | `7d1b499b6adf98b7f9ac1c8b497db0da2b10a7f6f7c64e663e5f52b6c05ef843` |
| `architecture/ADR-003-full-read-of-pickup-groups.md` | `507e88a5747695ba034c090e4de49c44c6c1c211d266b51ed192c5d6a7c194e1` |
| `architecture/ADR-004-refusal-signals-and-contract-change.md` | `05f33e7513a5d29bc3f143e7ff9874fb7a34bf6012942047ef53cc46c70b8478` |
| `architecture/ADR-005-identity-mock-change-operation.md` (unchanged) | `9e3556bdb0427989c628dec5554f4434be255947346154b9966ca14c4dd83a4d` |
| `architecture/ADR-006-job-control-through-the-backend.md` (new) | `a0bc16e7ecbe407e6d849127aa976849deac1e4f1493faf8e528b1c6753eaafc` |
| `checklists/requirements.md` (unchanged, spec stage) | `c02cdf3e8d14d4b1d40e83054089f7338422df7d5c787e130d75812266700430` |
| `checklists/open-items.md` (new: no open item) | `7f8820a341568d44bc730c508c18c94e5064f70de1dcaed3099379d8460b7365` |
| `checklists/spec-changes.md` (new: none) | `daba211573ea6246c43d4a5b4cd4d12693502d93f2c8a08204f90425333d1726` |
| `review/impact.md` | `add2f778f31d85066f002498966ca64613f5750acc990d21be611c400e1017e7` |
| `docs/architecture/architecture.md` (proposed change: F-009 section) | `38d128f73cadf0b78718b959e28bdb9bec6183516ca7345ab6ccdee01473a996` |
| `specs/009-joiners-movers-and-leavers/spec.md` (unchanged since G2) | `78b6708d75b20f50b021a5f7db590512d4a17efed9fcc5c3d9d4d50c85d95a4c` |

Contract, ADR, checklist and review paths are under `specs/009-joiners-movers-and-leavers/`. The spec was not
edited, so G2 stays valid (`checklists/spec-changes.md`).

## 2. Summary in five lines

1. The backend reads the pick-up groups' members and account state through CON-01, as the service and read only, every 15 minutes and on demand. The record is timestamped with the **start** of the run, so a slow run cannot stretch the hour: refusal at run start + 60 (`≥`).
2. On every request, the token's groups are narrowed to the confirmed groups. A stale record refuses (503, "We can't confirm your access right now. Try again in a few minutes."), a disabled account refuses (401, also when it left every group), and a gain asks for one new token.
3. Each observed change sends one `permission.change` event (at most one per replica). A health check on **its own one-minute timer** sends one `flow.failed` 30 minutes after the last successful run's start, whether the directory is down or the pick-up has stopped; F-008's rule raises the alert before the first 503 at 60.
4. A support administrator gets business records **and documents** only through F-008's check. F-012 job control goes through a backend relay that decides on confirmed groups (DEC-F009-04 option (b), ADR-006).
5. Identity mock 1.1.0, profile 1.3.0 (`directoryPickup`, `jobControl`) and pack 2.5.0 are added. No new dependency, store, region or Graph permission; run cost zero.

## 3. Trace coverage

- Covered: FR-001 to FR-029, NFR-001 to NFR-003 and SC-001 to SC-013, each mapped to a plan section and a test id
  in the plan's "Requirement-to-design map". New tests for this pass: TS-F009-CONF-08 (run-start age), CONF-09
  (disabled account kept), HLT-01 extended (stopped, never returns), HLT-05 (health trigger), HLT-06 (replica
  `flow.failed`), EVT-03 extended (different slots), ELV-01 and ELV-02 document cases, JOB-01 to JOB-04 (relay).
- Not applicable, with the reason stated: Story 4 scenario 7 and SC-011's last sentence (only if the pick-up is an
  F-012 job, which it is not; TS-F009-HLT-03 proves 0 F-012 alerts).
- Missing: none. GTE-SPEC-02 (tasks) is checked at G4.

## 4. Review results

Independent review pass 1 (`reviews/plan-review.md`, `470ef7a857b4`): 3 blocking findings. How each feedback item
was applied:

| Feedback item | Applied in |
|---|---|
| 1 Membership age from run start; `≥`; test | data-model §1, §3, §6, §10; port §2, §5; architecture Sequence 1 and 3; research R-01; TS-F009-CONF-08 |
| 2 DEC-F009-04 option (b) | ADR-006; `bff-job-control-relay.openapi.yaml`; data-model §11; port §7a; plan P7 row (no DEC-F009-04 condition), backend design, decisions; ring-fencing rows "Background job actions" and the P7 statement; threat T-21, T-22, TB7, P-06; architecture Sequence 6; TS-F009-JOB-01 to JOB-04 |
| 3 Health on its own timer; `directory-pickup-health` trigger; stopped test | data-model §6; port §5, §7; research R-05, R-08; ADR-002; architecture Sequence 4; TS-F009-HLT-01, HLT-02, HLT-05 |
| 4 Replicas | data-model §5, §6 (shared Dataverse outbox, Observed); research R-02; ADR-002; threat T-12; TS-F009-EVT-03, HLT-06 |
| 5 DEC-F009-03 (a) with frequency | plan decisions; research R-02; ADR-002; threat T-13 (likelihood H) |
| 6 Disabled accounts kept | data-model §1, §3; CON-01 `getUserAccount` (port, CON-01 delta, mock contract and delta); threat T-23, P-03; TS-F009-CONF-09 |
| 7 Support access on documents | plan source tree and backend design; port §6; ring-fencing documents row; TS-F009-ELV-01, ELV-02 |
| 8 Retry rule | profile schema `retryLimit`; port §1; CON-01 delta §6, §7; data-model §7; TS-F009-CON-02 |
| 9 IT-24 suite row | test-strategy "Suite modes"; quickstart |
| 10 503 message | `bff-access-change.openapi.yaml`; ADR-004; research R-11; data-model §3; TS-F009-MSG-01, CONF-01 |

No E-review was run by the agent in this pass; the reviewer runs the next pass.

## 5. Decisions, conditions and open items (owners)

| ID | Item | Owner | State |
|---|---|---|---|
| DEC-F009-01 | Timings 15 / 60 / 30 / 20 s / 3 | Product owner as architect | Decided 2026-12-04 |
| DEC-F009-02 | IA-13 deviation: full read, not delta | Product owner as architect | Decided 2026-12-04 |
| DEC-F009-03 | Restart gap accepted: overnight changes not logged by the hub every working day; directory audit holds them | Product owner as security lead | Decided (a) 2026-12-04 |
| DEC-F009-04 | Job control through the backend (ADR-006) | Product owner as security lead and architect | Decided (b) 2026-12-04 |
| DEC-F009-05 | Nested groups not expanded; client's identity team told | Product owner as architect | Decided (a) 2026-12-04 |
| DEC-F009-06 | Coordinator merges F-006 and F-007 into `sdd/F-009` before implement | Coordinator / tech lead | Condition; stop condition for implement |
| DEC-F009-07 | `environments/` profiles need `directoryPickup` and `jobControl` | Tech lead | Condition, before G5 |
| DEC-F009-08 | Person confirms the Graph `members` and `users/{id}` `$select` copies | Tech lead | Condition of G4 |
| CR-F009-01, 02, 03 | Additive contract changes (401/503 causes and 503 text; profile 1.3.0; relay routes) | Architect | For G3 |
| P-04 | Graph permission register `used_by` (human-owned) | Register owner | Carried, not a blocker |
| Gap | IT-24, IT-36, IT-74 sandbox-suite results cannot exist in this build (SYS-012 `sandbox: none`) | Product owner, for F-036 | Pilot readiness |
| Assumption | Real Entra access tokens live 60 to 90 minutes | Security lead (sandbox) | Sandbox run |
| Tasks size | Estimate 55 to 60; if larger, Story 6 (support elevation) splits to a follow-up feature (plan "Size for the tasks stage") | Product owner | G4 |

## 6. Changes since last submission

Resubmission after plan feedback 1. Spec unchanged since G2 (`78b6708d75b2`). New files: ADR-006, the relay
contract, `checklists/open-items.md`, `checklists/spec-changes.md`. Every other change is listed in section 4.

## 7. Agent self-check

- Applying feedback is not a gated stage (`prompts/apply-feedback.md`); the gate check was not run in this pass.
- No human-owned file was edited. No approval record was written. `docs/architecture/architecture.md` was updated
  as a proposal, as the plan-context rule requires.
- **Contract parse: not run.** The feedback asked for a node parse of the JSON and YAML contracts. Every `node` and
  `python3` command was refused by this session's permission settings (**Observed**). The command for a person is in
  `plan.md` "Carried checks". Spectral lint is carried to G7 with the product CI.
- **Not run**: build, test, lint, type check, `check_residency.py`, `check_graph_scopes.py`. No code was changed.
- F-006 files were read from `sdd/F-006` with `git show` (read-only).
- Stop events: none. Injection suspects: none.

## 8. Recommendation (agent's recommendation, not a decision)

Have a person run the contract parse command in `plan.md` "Carried checks". Then approve G3 with conditions:
accept CR-F009-01 to CR-F009-03, keep DEC-F009-06 as a stop condition for implement, and carry DEC-F009-07,
DEC-F009-08 and P-04 to their owners.

Waiting for human decision on G3.
