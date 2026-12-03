Ready for review

# G3 pack — F-008 Audit, Labels, Security Monitoring and Privileged Access — prepared by agent for human review

Revised after plan feedback 3 (2026-12-01). Sections 1, 3, 5, 6 and 9 are regenerated from the current files. **This gate also re-approves `spec.md`** (section 9, condition 1).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` (**re-approval**; G2 approved `729baa642f0b`) | `a94371522242808f84447d350745e3eb91255f593dfdbcc2ff4349431341f612` |
| `specs/008-audit-labels-security-monitoring/plan.md` | `ce81b16f1028da4c510c5a040c62d4380631df15dabdd91a3001d45b7793da80` |
| `specs/008-audit-labels-security-monitoring/research.md` | `8fe89f59d483b96ec35c3c29adf812532b30c384bf48900bb84d9169267e6dda` |
| `specs/008-audit-labels-security-monitoring/data-model.md` | `7cace2a3252439cc3c1bc6f686cad6eb49f2a6ad7417b748c49ad1843d44cb8e` |
| `specs/008-audit-labels-security-monitoring/quickstart.md` | `35787acb1c3d2e57b391d08e84b97642f50ee37c4decab4c555e67df557f183a` |
| `specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml` | `34505d18690684dd11b23373c41f30f97c4f2c3c51bbc314ccbfb77d6dc0e23a` |
| `specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml` | `480b71efde72d3a55397d866c97cd82eb0bb18b37510b7f43d6c079be1d831c5` |
| `specs/008-audit-labels-security-monitoring/contracts/privileged-access-mock.openapi.yaml` | `65ed9dd5bd231de79c6519114835d1e2ea1a5bb94ea2ae4c7803060ae19d7621` |
| `specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml` | `504e79b55eba4fe1b163d8fbc92ab161ff9e53b663260223adecc3f922d23561` |
| `specs/008-audit-labels-security-monitoring/contracts/seedless-mock-runs.openapi.yaml` | `e1b4ab2db2ead78c9b7a7f4b93c68002d5691c80b4ab83dae95fc18b344c0163` |
| `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` | `19b5fe6bf04e14deafa7707cadb8b363af2aa0fff0e37988d716791604674001` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-001-elevation-record-and-outbox-in-dataverse.md` | `bc41b2e294f516094a81febc92b3aeca809179b1b03933cc8c2590a59c2a17a7` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-002-backend-mocks-on-the-f002-server.md` | `2f71e9ab9bdb07082287279fb9b49e8c4568e103bfe8e1448970ddbe4c63651f` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-003-con12-graph-operations-and-permissions.md` | `71e48f5cd68c8b766fa6e4f1ccfa0bd97d3d3c5091d8bc1324aec464871d7cd9` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-004-outbox-dispatch-and-elevation-reconcile.md` | `965126f63ed73c1e4007d51756f9f74a2d43c1b645645fb00e64ffa9ba26ae93` |
| `specs/008-audit-labels-security-monitoring/architecture/ADR-005-shared-security-domain-module.md` | `ddd0ca6dbaf7db59802fee464fdeb5f3515be5e5862590cbb65850ee6cb3464e` |
| `specs/008-audit-labels-security-monitoring/connector-specifications.md` | `d676692a7fe578802767133565b69895d4864402c6898b613326af1bea92e346` |
| `specs/008-audit-labels-security-monitoring/mock-specifications.md` | `aa7ce0ee344c98540ac8d72ef722ec9fd16be99f00969ab8c47c39bb54184fd9` |
| `specs/008-audit-labels-security-monitoring/threat-model.md` | `9cedbd2b5731643de60b3d445441257d338e23aa264fde628933822d03cf2bab` |
| `specs/008-audit-labels-security-monitoring/privacy-assessment.md` | `730386bc9fd43c2ec509c7da1b4119bb1ad9b7770c8680b72187c5d10595bb1f` |
| `specs/008-audit-labels-security-monitoring/ring-fencing-residency.md` | `86a76dad58408b1e9928155ebeda0324d02a1d6f7c0f337bea37d27c524eb742` |
| `specs/008-audit-labels-security-monitoring/nfr-verification-plan.md` | `eb9dd1bca958b0b1c637521f25aca94d937392b7debaa6f4fa48612555152898` |
| `specs/008-audit-labels-security-monitoring/test-strategy.md` | `2c817bbe562952a570d9f9e0bf98476f10b066d5f8bd1d9a776613945ec2ec1c` |
| `specs/008-audit-labels-security-monitoring/cost-model.md` | `e5cd05e50700e01cf7cfd4aa35e221cdfbf96746a642a6f9decde0192d5e18d3` |
| `specs/008-audit-labels-security-monitoring/change-requests.md` | `971ca3225a0cfb31c53041f4d27f045f332b452c840ebce14044f23ed39cfd02` |
| `specs/008-audit-labels-security-monitoring/checklists/quality.md` | `af94960b0954edaa655270fe34c071e561b954fd21a84b359080350d6ddcedd9` |
| `specs/008-audit-labels-security-monitoring/checklists/open-items.md` | `da39205dbcf257aced78fd52df09bf84b88666237d1452d830f049d1d85007ff` |
| `specs/008-audit-labels-security-monitoring/checklists/spec-changes.md` | `868b2e27ab1d802ece65c28e245e478d472be17b3f51b3b5e53ef125d351122d` |
| `specs/008-audit-labels-security-monitoring/checklists/requirements.md` | `a58040238dad3b8ce9a13382768a800adbb47d026194397625b6c052e84bce57` |
| `docs/architecture/architecture.md` (proposed change: F-008 section, S-1, S-2, S-7) | `3ce2f2d61aaf201c5c4672feee23127ff5e9b30d2fc827895e709ddeab1c1df0` |

Not for G3 approval: `governance/packs/008-audit-labels-security-monitoring/G2-pack.md` (unchanged this round; it records G2 against the G2 spec hash).

## 2. Summary in five lines

1. Three connectors (CON-12, CON-13, CON-14) on the F-002 framework, and three mocks mounted on the F-002 mock server (ADR-002).
2. The hub-side rules live in one new shared module, `packages/security-domain` (ADR-005): elevation request (reason at most 500 characters, D-RSN), the hub's own approval check (D-APR; the hub's clock decides, D-CLK; lapse boundary D-LAPSE), the active check (which also returns the role's scopes and levels, D-SCP), access report, event builder, outbox.
3. The elevation record is **append-only** in Dataverse through CON-08: a request is written once, each later step is a new row, the outcome is derived. The event outbox and a small read-cursor table are working state (ADR-001, D-STO, D-CUR). F-008 depends on F-005; the Dataverse adapter tasks start after it is merged and an in-memory adapter serves simulated mode until then (OD-1).
4. No event is lost: an outbox with no attempt cap and an idempotency key per batch (ADR-004). Audit events are forwarded through the same path. The hub also reads the tool's refused approval attempts with an opaque cursor the tool issues, and sends them to the monitoring tool (**Proposed** until the baseline changes, CR-F008-04). An `access.denied` event carries `door` and `requestId` in its detail, for F-043.
5. The F-003 generator is extended: 8 role-only staff accounts, 31 audit events, 20 access plants, 6 fault fixtures, inputs for the two seedless mocks, answer-key entries. No new package.

## 3. Trace coverage

- **Covered in the plan:** FR-001 to FR-037 and NFR-001 to NFR-005, each mapped to a component and a test ID (plan "Requirement-to-design map"; `test-strategy.md`). Every acceptance scenario US1-1 to US4-17, including US1-19, US1-20 (Proposed) and US2-13, has a test ID (TS-ELEV-20, TS-ATT-01, 02, TS-CUR-01, TS-PAM-05, TS-EVT-07). Plan feedback 2 added TS-CUR-01 and TS-OBX-02 and extended TS-ELEV-03, TS-ELEV-13 and TS-ATT-02. Plan feedback 3 added TS-CUR-02 and extended TS-EVT-03 and TS-ATT-01.
- **Missing:** none at plan level. `check_traceability.py` fails because `tasks.md` does not exist yet; that is the G4 check (**Inferred** from the stage, not re-run in this round).

## 4. Review results

- **Independent review, pass 2** (`reviews/plan-review.md`): 2 blocking findings (the `since` clock; the reason length) and 4 worth-fixing items (FR-003 wording, FR-004 wording, `unmatched` in `ElevationStep`, P4 evidence). All are addressed by plan feedback 2 (section 9 lists where). A third independent review of this revision has **not** been run (E02, E03, E04, E07, E12, E14 and E13 remain **not run**).
- **Agent self-check (Observed in this round):** the file hashes in section 1 were computed (`shasum -a 256`) from the files after the last edit. Every plan and design file cites spec hash `a94371522242` (grep finds the previous hash `104a8be1c81a` only in the review history `reviews/plan-review.md`, and the earlier `49e555abfe4e` only in review and impact history). `reason` no longer appears as a detail key or as `reason=` in the spec, data model, research, contract, tests or threat model (grep; the free-text `reason` field of the request is unchanged). The edited YAML in the monitoring contract was read back by eye only. The JSON and YAML parsers, the gate check and Spectral were **not run** (the sandbox refused the parser command; Spectral is not installed, OD-4). Run a parser over the contracts before approving.

## 5. Assumptions and open questions

| Item | Owner | By |
|---|---|---|
| **Re-approve `spec.md`** (hash `a94371522242…`; edits listed in `checklists/spec-changes.md`, rows 1 to 46) | Product owner | This gate (G3) |
| **P4 import rule:** add a rule to `.dependency-cruiser.cjs` that keeps `packages/security-domain` free of connector, mock and HTTP imports (CHK035). Until then principle P4 is not met | Architect (the product owner holds the role) | Before the first `packages/security-domain` task |
| **OD-3** Confirm each Graph path, version, permission and metering fact in ADR-003 (all marked Confirm) against Microsoft's documentation | Connector engineer, security lead | **Before G4** (a condition of G4, not of G3) |
| **OD-2** Approve the four CON-12 register entries (CR-F008-02) before any code that requests the permission | Security lead (client approval for live) | G4 |
| **OD-4** Install Spectral; add an override in `.spectral.yaml` for copied vendor interfaces | Architect | Before the first task that runs the contract check |
| **OD-5** Merge the base branch into `sdd/F-008` (catalogue `general` for SYS-010, commit `bdacbb6`); stays a stop condition for implement | Tech lead | Before implement |
| **CR-F008-04** Baseline change: CON-14 lists refused approval attempts, by cursor. FR-003's Proposed sentence, US1-20 and P-16 stay **Proposed** until it is made | Product owner | Before live |
| **Secret scan:** the repository has no secret-scan command; G5 relies on the pipeline's secret scan | A person confirms the pipeline runs it | G5 |
| Glossary: add the nine accepted terms (`glossary.yaml` is human-owned) (CHK031) | Glossary owners | Before G5 |
| `features.yml`: add F-005, F-004, F-003 to F-008's `depends_on`; briefs for event producers F-004, F-006, F-012, F-019 (CHK026, CHK027) | Product owner | Next replanning |
| P-10: the client confirms that its privileged access tool reports approver groups | Client, via the security lead | Before live |
| CR-F008-01 SIM 10.2: seven new settings (P-08) | Product owner | G7 |
| CR-F008-03 Dataverse schema: four `security` tables (request, step, outbox, read cursor), with the append-only, outbox and cursor rules; F-005's data model and CON-08 mock gain the same four | Architect | With F-005 |
| **Confirm the key `refusal`** (author's proposal, D-REASON): feedback removed `reason` from the detail keys; FR-003 and US1-20 still need the refusal code carried, so it moves to `refusal=<code>`. Reject if the code should be dropped | Product owner (as security lead) | This gate (G3) |
| Proposals P-F008-01 to 07, P-16, P-17 | Owners named in plan and spec | G3 |
| D12 decisions still open: REG-004, correction of immutable records, staff notice | Compliance owner (the product owner holds the role) | G3 |
| Residual risks T-PAM-04, T-STO-02 | Security lead | G3 |
| Cost questions Q-1 to Q-4 (no prices in the register) | Cost owner | G6–G7 |

**Decided by the product owner on 2026-12-01** (recorded in the plan's decisions table with owner and date; checklist items ticked): D-CLK (CHK003), D-SCP (CHK004), D-ATT (CHK005, as Proposed), D-WIN (CHK006), CHK018, OD-2 (CHK028), D-CLS-ID (CHK030), D-CLS-ROLE (CHK032), D-STO (append-only record), D-DOOR, OD-1, OD-3 (as a condition of G4), OD-5, and, in plan feedback 2, **D-CUR** (CHK033, opaque cursor) and **D-RSN** (CHK034, reason at most 500 characters); in plan feedback 3, **D-REASON** (CHK036, reason text never leaves the hub) and **D-CUR-400** (CHK037, a refused stored cursor is cleared and the feed re-read).

## 6. Changes since last approval

This pack replaces the G3 pack of plan feedback 2. **Since it (plan feedback 3):**

- **Reason text never leaves the hub (D-REASON):** `reason` removed from the detail keys in FR-010, `data-model.md` §3, `research.md` and the monitoring mock contract (pattern and description). TS-EVT-03 now requires the event builder and the monitoring mock (400, nothing stored) to refuse a detail carrying `reason=`. The refusal code of a refused approval attempt moves to a new key `refusal` (US1-20, TS-ATT-01, T-PAM-07 and privacy row P-06). `spec.md` changed (row 46); the monitoring mock specification states the refusal.
- **Stored cursor refused (D-CUR-400):** confirmed as a decision. `data-model.md` §2 and connector specification CON-14 §7 state that on a 400 to a stored cursor the hub clears that cursor and re-reads from the first page, duplicates ignored by `eventKey`; recorded in the plan's decisions table; architecture S-7 gains the failure line; new hub-side test TS-CUR-02.
- Checklists regenerated: `quality.md` has 37 items (CHK036, CHK037 added and ticked), `spec-changes.md` row 46, `open-items.md`, `requirements.md` note; `review/impact.md` lists the effects. Hashes in section 1 and the spec hash cited in the plan, research, data model and threat model are those of the files as left.

**Earlier (plan feedback 2):**

- `spec.md` changed (rows 41 to 45 of `checklists/spec-changes.md`): FR-002, US1-3 and P-03 (500-character reason); FR-003, US1-5, US1-20 and P-16 (the tool logs each refused attempt; the hub's sight of it is Proposed; the cursor); FR-004 (access ends no later than 2M − 1 minutes after submission; same number and bound).
- **Cursor (D-CUR):** `since` replaced by an opaque `cursor` on `GET /pam/requests` and `GET /pam/approval-attempts` in the mock contract, ADR-004, the connector specification, the mock specification, research, CR-F008-04 and architecture S-1 and S-7. The hub stores the last cursor in a new working-state table `srih_readcursor` (data model §2, ADR-001, CR-F008-03, plan, cost model). New tests: TS-CUR-01, TS-OBX-02; TS-ATT-02 and TS-ELEV-13 extended so an item stamped earlier than the last read is still listed and sent once; threat T-STO-04.
- **Reason length (D-RSN):** 500 characters in FR-002, P-03, US1-3, the plan's decisions table, the contract (400 text, `maxLength: 500`), the data model, and TS-ELEV-03 (500 accepted, 501 refused, 4 KB body is 413).
- **Review wording:** `unmatched` removed from `ElevationStep` and kept as an event only (data model §1, §2, §3; pack schema gains `expectedUnmatchedEvents`); P4 in the plan is "PASS when the architect adds the import rule", and the rule is an open item (CHK035, `checklists/open-items.md`).
- Checklists regenerated: `quality.md` now has 35 items (CHK033, CHK034 added and ticked; CHK035 added and open), `spec-changes.md` rows 41 to 45, `open-items.md`, `requirements.md` note; `review/impact.md` lists the effects.

## 7. Agent self-check

- Rules followed: A1, A4, A6. No human-owned file edited (`governance/` standards, `.dependency-cruiser.cjs`, `.spectral.yaml` and `features.yml` changes are listed as open items or change requests). `docs/architecture/architecture.md` is the one shared file this feature proposes a change to, as before.
- Checks: build, test, lint, type check, security scan, residency and graph-scopes were **not run** in this round: no code changed. The gate check was **not run** (applying feedback is not a gated stage).
- Stop events: none. Injection suspects: none.

## 8. Recommendation (agent's recommendation, not a decision)

Approve G3 with conditions: re-approve the spec, and carry the conditions of section 5 forward (the P4 import rule before the first `packages/security-domain` task; OD-3 and OD-2 before G4; the secret-scan condition at G5; the baseline change before live). None of them changes the design. Request an independent plan review of this revision.

**Alignment:** what exists — repository, connector and mock frameworks, synthetic pack (F-001 to F-003). This stage adds the first real backend connectors and the support-access control. Matches the founding principles ("every access logged", "logs to the client's security monitoring", "audit kept seven years"); the append-only record and the refused-attempts read strengthen "every access logged". **Drift to watch:** the refused-attempts read and its cursor go beyond SIM 5.3, so they stay Proposed; the hub clock can refuse an in-time approval when its read is late (fails closed); the cursor adds a fourth Dataverse table that F-005 must carry. **Differentiator idea:** the access report plus the alert record give the client a ready-made monthly "privileged access review" pack (NFR-SEC-A05 measure); F-034 could export it as one signed page.

## 9. Conditions and open items (regenerated from `checklists/open-items.md` and `checklists/spec-changes.md`)

**State of the checklist:** 37 items. 33 ticked (12 of them settled by plan feedbacks 1, 2 and 3 on 2026-12-01). 4 unticked, none a Blocker: CHK026 and CHK027 (listed for the next replanning), CHK031 (glossary edit before G5) and CHK035 (the P4 import rule, for the architect). No Blocker and no High item remains open.

**Conditions of this approval:**

1. **Re-approve `spec.md`.** G2 is STALE because the spec changed after it (`729baa642f0b` → `a94371522242`). Read `checklists/spec-changes.md` (46 rows) first. The re-approval is part of approving this gate.
2. **Record the decisions of plan feedbacks 2 and 3** (plan "Decisions and waivers": D-CUR, D-RSN, the review wording, D-REASON and D-CUR-400): done in the plan, with owner and date. One thing needs your word: the new key `refusal` (section 5).
3. **Carry forward** (not blocking G3): the P4 import rule (before the first `packages/security-domain` task), OD-3 and OD-2 (before and at G4), OD-4 (before the first contract-check task), OD-5 (before implement), the secret-scan condition (G5), the glossary edit (before G5), the baseline change CR-F008-04 and the client's confirmation of P-10 (before live), the `features.yml` changes and F-005's fourth table (next replanning).

**Findings of `reviews/plan-review.md` (pass 2) and where each is settled:**

| Finding | Settled by |
|---|---|
| Blocking: `since` has no clock | D-CUR; cursor in `privileged-access-mock.openapi.yaml`, ADR-004, connector and mock specifications; `srih_readcursor`; TS-ATT-02, TS-ELEV-13, TS-CUR-01 |
| Blocking: reason length 500 against "no limit" | D-RSN; FR-002, P-03, US1-3; contract, data model; TS-ELEV-03 |
| Worth fixing: FR-003 "Each refused attempt MUST be logged" | FR-003 now says the privileged access tool logs it; US1-5 marks the hub's sight as Proposed |
| Worth fixing: FR-004 "at most 2M − 1 minutes of access" | FR-004 now says access ends no later than 2M − 1 minutes after submission |
| Worth fixing: `unmatched` in `ElevationStep` | Removed; event only (data model §1, §2) |
| Worth fixing: P4 evidence is a rule that does not exist | Plan P4 "PASS when the architect adds the import rule"; CHK035 in `open-items.md` |
| Cosmetic: T-PAM-06 and T-PAM-07 above T-PAM-05 | Not changed (reviewer: no fix needed for approval) |

Waiting for human decision on G3.
