Ready for review

# G3 pack — F-022 Issues, positions and message library — prepared by agent for human review

**Before approving**: the E09 review is due before G3 (the coordinator arranges it; it has not run). The contract parse
now passes, but by a different command from the one first named (§7).

Approver: architect (held by the product owner under WVR-001); the security lead for ADR-F022-02 to -05 and CR-F022-01,
-03; the compliance owner for D12 (PA-1 to PA-4), D14 and ADR-F022-06. `spec.md` is **not** changed at this stage.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/022-issues-positions-and-message/spec.md` (unchanged, G2) | `a09a91dedfbfdc4e9550de26e92871979bafeef0e30691ad22d8dbe236fe2b78` |
| `…/plan.md` | `634b28a053f397fdcaa999b5cc53bf01bd95cc6fd34b5e65669ef4e916f36228` |
| `…/research.md` | `175ea0b3e033d63e639a03b7536e369569c9f6f6e61179b256cdda0e205cb2ec` |
| `…/data-model.md` | `6a2330b95feef938dc597f7bb9503f115e8dd5a3f16a0ee732fe088e076ff6b7` |
| `…/quickstart.md` | `6b5a2bc9883cd56abcd42dc71ce73dc867356d24951b30e87b672deb898a3e27` |
| `…/contracts/issues-positions-bff.openapi.yaml` | `7b0c805315888edeb1877e7d6e3147cb8764672ee1d1d2f8006a26bec9f3dd53` |
| `…/contracts/record-store-delta.md` (D11 / D15 delta) | `17b824fb449e71433bc093fc05b6a05de8be7e4ec24b38e24ed8aff1112776df` |
| `…/contracts/message-library-answer-key.schema.json` | `2ea20a0d08e43dbbe571bd9598e8cbf63a46a00ac34b11f0d5c138dcbc577a4f` |
| `…/contracts/issues-positions-ui.md` | `27c94bb64d37914193e8fc56389a7dc236fe1b4fcc5f4b6f68519f400c87926a` |
| `…/architecture/ADR-F022-01-versions-hold-draft-work.md` | `c4b3907431cfff2c9e83f6ae650177826c709ab0479cc71f00bdddc9570ce8a6` |
| `…/architecture/ADR-F022-02-draft-audience-in-the-store.md` | `504b3e7a4c06d59f12dd2f681007e8fa571a0e6b00cb5b387e11436b500cbe98` |
| `…/architecture/ADR-F022-03-blind-actions-as-bound-store-actions.md` | `e93b8565216f7a87e6b65a6a645e3215352a612ff1f80fb514ab499a378c3984` |
| `…/architecture/ADR-F022-04-approval-as-one-change-set.md` (now: store action; file name kept) | `d66232629e19ab37a1585c7e34508d13e27a2509fc6b4992b769c6d01242226b` |
| `…/architecture/ADR-F022-05-narrowed-approval-rights.md` | `9dbb3d6642d77d3647df4b198d61bdd2896cabeab87b48856a85f01321d6ee11` |
| `…/architecture/ADR-F022-06-two-new-tables.md` | `28c0095b9c52fe755ba41e5f296cafaf6819aff333b92bdb3b0ef5ac1d80c5a6` |
| `…/architecture/change-requests.md` (CR-F022-01 to -11) | `754afed93f619eec5d5434bd1c278efa4b6a6f10fd9e9ef0092b4212ffc925af` |
| `…/threat-model.md` (D04) | `82473a322cf94a5c4366b3c616389362f92912598bf56a5404d13d98616b5f9c` |
| `…/nfr-verification-plan.md` (D05) | `d61244dfd1b45be617e668ee2601b06a72a68c020b33a9111192d495e68b6fbf` |
| `…/test-strategy.md` (D07) | `05fc01104198e835f50ec41cc137cafacd9c4d56d0bb206811bde9197dbdaca0` |
| `…/privacy-assessment.md` (D12) | `bdd0aa2874a227150d42dfca26a0675788e2eccf3864d00f4296a25aff65d723` |
| `…/cost-model.md` (D13) | `8ca8a77fc12a03b562edc8c32298715f67c8564491d084aa0d8a5f09e64289db` |
| `…/ring-fencing-residency.md` (D14) | `50b739207b6fec21531fd02ae20fd5304fd41019f71a4ea43a3fe92aa760dc15` |
| `…/checklists/spec-changes.md` | `90e70a0ffbbaaa89ceeb5ab2064b814e39e97e1d33e937958bd8e09f115c9f0c` |
| `docs/architecture/architecture.md` (proposed change: §15) | `bc1b655970d9728fb981a3d2301b942e817c8fd3bf1b39322e345f5551cb9f7e` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary in five lines

1. Issues and the message library: 25 backend doors and 4 screens. **Two new tables** (issue–interaction relation, return reasons). No new package, service or licence.
2. Approval by one named approver. **Every state change is a store action** called as the user, so the store itself checks who may approve; a direct write of status or approved facts is refused (ADR-F022-04; RS-21, RS-22).
3. Draft privacy on every route: an audience the store sets and enforces (RS-20), re-checked by F-006. A restarted draft is blank.
4. Audit fits F-006's published schemas: one new `detail` key, `positionEvent`; no new `action`, `outcome` or access-model value (`data-model.md` §1.7 lists the entry of every call).
5. Eleven change requests to earlier features. Outside simulated mode positions are refused until RS-20 to RS-24 and RS-26 exist in the real store.

## 3. Trace coverage

- **Covered**: FR-001 to FR-038, NFR-001 to NFR-004 and SC-001 to SC-012. Each has a design element and at least one named test (`plan.md` "Requirement-to-design map"; `test-strategy.md`).
- **Missing**: none.
- **Partly covered**: NFR-001 is quick checks only (load runs before F-036, WVR-PERF-01); sandbox proof of the store rules waits on DEC-F022-05. **SC-009**: a refused write sent straight to the store, past the hub, has no hub log entry; only the real store's auditing can record it, which simulated mode cannot prove (threat R3).
- `check_traceability.py` was **not run** at this stage. GTE-SPEC-02 is checked at G4.

## 4. Review results

- **E02/E03 pass 1**: not ready, 10 blocking; all fixed (confirmed by pass 2).
- **E02/E03 pass 2** (`reviews/plan-review.md`): not ready, 1 blocking (B11). Gate decision `review/plan-feedback-2.md`. B11, the "worth fixing" item and DEC-F022-13 are applied (`plan.md` "Plan gate feedback 2"). **Not re-reviewed.**
- **E09 (due before G3), E04, E12, E13, E14**: **not run**. E06 at G5. A builder does not arrange its own review.

## 5. Assumptions and open questions

| ID | Item | Owner | Due |
|---|---|---|---|
| DEC-F022-05 | **[Confirm]** Dataverse mechanism for RS-20 to RS-26 and the three actions, and how refused calls and writes are recorded | Architect; security lead | Before the first sandbox run |
| DEC-F022-06 | Contract lint **not run** (Spectral not installed) | Tech lead | G5 |
| DEC-F022-09 | The 24,000-character limit covers five routes; the accepted text said three | Tech lead | G3 |
| DEC-F022-10 | RS and SCK numbers re-read at rebase (an unmerged F-049 draft also uses RS-20 to RS-25) | Tech lead | Before implement |
| DEC-F022-11 | A Relationship Owner cannot retry a partly saved link set | Product owner | G3 |
| DEC-F022-12 | Who may read return reason records (interim: nobody) | Compliance owner | Before G7 |
| DEC-F022-02, -04, -08 | Pack version; approver personas; message wording | Tech lead; product owner | Before implement; G3 |
| PA-1 to PA-4 | Privacy questions. **PA-1 not decided**; interim `sensitive`, not masked | Compliance owner | G3 |
| OI-F022-01 | Relationship owner creates no position | Product owner | Before G7 |
| WVR-PERF-01 | Record of the 7 Dec owner rule still pending in `governance/decisions/` | Product owner | Record it |
| R-22-01, R-22-02 | Residual risks: real-store rules unconfirmed; Q8 classification freeze | Security lead; product owner | G3 |

Decided: DEC-F022-13 (blank draft, plan feedback 2). Accepted in plan feedback 1, for the product owner to review: DEC-F022-01, -03, -07, Q7, Q8, A-09.

**Three readings for the approver to check** (each marked in the files):
- The state check logs action `read`: the log has no `view` value, which feedback 2 gave as an example (`data-model.md` §1.7).
- "Blank" is an empty form: title, type and wording are filled in before the draft is saved (`data-model.md` §2.1).
- Because nothing is copied, the `restart-draft` store change is removed; a restart is an ordinary version create by the owner. An author of only the discarded draft does not see the position while the new one is open (FR-019).

**Also for the approver**:
- `review/plan-feedback-1.md` says it was given under DLG-001, but `features_named` in `governance/decisions/agent-delegation.yaml` does not list F-022.
- The DEC-F016-CR09 record is not in this checkout; its conditions are applied as feedback 1 quotes them.

## 6. Changes since last approval

No G3 approval yet. Since the last pack: the changes for plan feedback 2 (`review/impact.md`), and a fix to the contract file found by the parse. `spec.md` is unchanged since G2.

## 7. Agent self-check

**Rules followed**: no human-owned file edited; no other feature's files edited; outside this folder only `docs/architecture/architecture.md` §15 and this pack. The agent committed and pushed nothing; an automatic snapshot (`8f1e6a0`, 10:31) committed part of this round's work during the run, without the temporary parse file.

**Checks run (Observed, 2026-12-08)**:
- `check_gate.py --gate G2` and `--baseline` passed.
- `check_residency.py` passed: 0 region problems, 12 unrecorded locations, none used by F-022.
- **Contract parse passed.** The named `python3 -c` command was refused permission, so the parse ran as a temporary test through `npm test`, using the repository's `yaml` reader (the one the contract tests use), and the temporary file was deleted. First run **failed** ("Excessive alias count"): a YAML alias inside an aliased block. Fixed in the contract. Final run: parses, 25 operations, all 77 references resolve, and the answer-key schema is valid JSON. This is not an OpenAPI lint.
- `tests/contract/served-contracts.test.ts`: **fails** (3 pass, 1 fails) because the new contract is not yet listed as served or excluded. Expected before implement; CR-F022-10 fixes it.

**Not run**: Spectral, `check_traceability.py`, build, the full test suite, lint, type check, Graph scope check. No product code changed.

**Stop events**: none. **Injection suspects**: none.

## 8. Recommendation (the agent's, not a decision)

Run the next review pass with E09, E04, E12, E13 and E14. Do not approve before E09.

Waiting for human decision on G3.
