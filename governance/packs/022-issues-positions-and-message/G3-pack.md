Needs input

# G3 pack — F-022 Issues, positions and message library — prepared by agent for human review

**Input needed before approval**: someone with permission parses the contract file (plan feedback 1, B3). The command is
in §7.

Approver: architect (held by the product owner under WVR-001); the security lead for ADR-F022-02 to -05 and CR-F022-01,
-03; the compliance owner for D12 (PA-1 to PA-4), D14 and ADR-F022-06. `spec.md` is **not** changed at this stage.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/022-issues-positions-and-message/spec.md` (unchanged, G2) | `a09a91dedfbfdc4e9550de26e92871979bafeef0e30691ad22d8dbe236fe2b78` |
| `…/plan.md` | `2141eea2ec5a70836df6786d08659b22f8da0dc9d241fa26911fc3b9388df335` |
| `…/research.md` | `33d8d056af28c6720779894ba278b25bd51b82e006e7da43cc32099f4be8ab9b` |
| `…/data-model.md` | `a91edf743328b18d987bc4db7e2eee391b05fd227a6cd8ad86e5cd27aea8f0a4` |
| `…/quickstart.md` | `6b5a2bc9883cd56abcd42dc71ce73dc867356d24951b30e87b672deb898a3e27` |
| `…/contracts/issues-positions-bff.openapi.yaml` | `4227481b069a6c2be8ded8453a401afa30f2ad8e67db4dafe853a9d6dabf4d2b` |
| `…/contracts/record-store-delta.md` (D11 / D15 delta) | `59bef1b71620f418ca5e3e8c225ed0bbdd8756192e117bee5a1ba52f18f00c9f` |
| `…/contracts/message-library-answer-key.schema.json` | `2ea20a0d08e43dbbe571bd9598e8cbf63a46a00ac34b11f0d5c138dcbc577a4f` |
| `…/contracts/issues-positions-ui.md` | `70504739b81fc8024f86d94fe5491b979ff594efcfa65357c123d68c9c7753b9` |
| `…/architecture/ADR-F022-01-versions-hold-draft-work.md` | `c4b3907431cfff2c9e83f6ae650177826c709ab0479cc71f00bdddc9570ce8a6` |
| `…/architecture/ADR-F022-02-draft-audience-in-the-store.md` | `77a1e62a9dc710eee9e4d4b96989d863f3a995fe843b3aa0a7bbb664be4555bf` |
| `…/architecture/ADR-F022-03-blind-actions-as-bound-store-actions.md` | `f656eeeea9706b1b86c80ad382a65b7e8b39e54819e7ec63e24396c7424dffa9` |
| `…/architecture/ADR-F022-04-approval-as-one-change-set.md` (now: store action; file name kept) | `d66232629e19ab37a1585c7e34508d13e27a2509fc6b4992b769c6d01242226b` |
| `…/architecture/ADR-F022-05-narrowed-approval-rights.md` | `bb31c26d82171d11e957113545c58dbbcd116bc83e6d0245f9844dfee8280243` |
| `…/architecture/ADR-F022-06-two-new-tables.md` | `28c0095b9c52fe755ba41e5f296cafaf6819aff333b92bdb3b0ef5ac1d80c5a6` |
| `…/architecture/change-requests.md` (CR-F022-01 to -11) | `e3ca633c0f046962b04b5134802dc28becd4dc84dc63c98ef64e3247a7a39715` |
| `…/threat-model.md` (D04) | `64fbc9a33101487a3079065a70a5f9d5e664cf33adaccd8cedc0e1a8699420c2` |
| `…/nfr-verification-plan.md` (D05) | `d61244dfd1b45be617e668ee2601b06a72a68c020b33a9111192d495e68b6fbf` |
| `…/test-strategy.md` (D07) | `c670a7f7a939b6d503c224c4eb7fb1409c3c21b3a3146dedf2b1f5b6685df15b` |
| `…/privacy-assessment.md` (D12) | `bdd0aa2874a227150d42dfca26a0675788e2eccf3864d00f4296a25aff65d723` |
| `…/cost-model.md` (D13) | `8ca8a77fc12a03b562edc8c32298715f67c8564491d084aa0d8a5f09e64289db` |
| `…/ring-fencing-residency.md` (D14) | `50b739207b6fec21531fd02ae20fd5304fd41019f71a4ea43a3fe92aa760dc15` |
| `…/checklists/spec-changes.md` | `8912e624499966471c0d2079e1c8e906083b047ba4fdb228644215252bdd8ba4` |
| `docs/architecture/architecture.md` (proposed change: §15) | `4cafd6b8d28b89a198a817db76dc77d830d3e78266abfb560d26c7ea7d20be85` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary in five lines

1. Issues and the message library: 25 backend doors and 4 screens. **Two new tables** (issue–interaction relation, return reasons). No new package, service or licence.
2. Approval by one named approver. **Every state change is a store action** called as the user, so the store itself checks who may approve; a direct write of status or approved facts is refused (ADR-F022-04; RS-21, RS-22).
3. Draft privacy on every route: an audience the store sets and enforces (RS-20), re-checked by F-006.
4. A blocked S&E Lead learns only whether the hidden change can be set aside. No service identity reads or writes a business record (ADR-F022-03).
5. Eleven change requests to earlier features. Outside simulated mode the new position operations are refused until the real-store rules exist.

## 3. Trace coverage

- **Covered**: FR-001 to FR-038, NFR-001 to NFR-004 and SC-001 to SC-012. Each has a design element and at least one named test (`plan.md` "Requirement-to-design map"; `test-strategy.md`).
- **Missing**: none.
- **Partly covered**: NFR-001 is quick checks only (load runs before F-036, WVR-PERF-01); sandbox proof of the store rules waits on DEC-F022-05.
- `check_traceability.py` was **not run** at this stage. GTE-SPEC-02 is checked at G4.

## 4. Review results

- **E02/E03 pass 1** (`reviews/plan-review.md`): not ready, 10 blocking. Gate decision `review/plan-feedback-1.md`. All ten and every "worth fixing" item are addressed (`plan.md` "Plan gate feedback 1"), except that B3's parse is still to run. **Not re-reviewed.**
- **E09 (due before G3), E04, E12, E13, E14**: **not run**; asked for at the next review pass. E06 at G5. A builder does not arrange its own review.

## 5. Assumptions and open questions

| ID | Item | Owner | Due |
|---|---|---|---|
| DEC-F022-05 | **[Confirm]** Dataverse mechanism for RS-20 to RS-26 and the three actions | Architect; security lead | Before the first sandbox run |
| DEC-F022-06 | Contract parse (before approval) and lint **not run** | Tech lead | G3; G5 |
| DEC-F022-09 | The 24,000-character limit covers five routes; the accepted text said three | Tech lead | G3 |
| DEC-F022-10 | RS and SCK numbers re-read at rebase (an unmerged F-049 draft also uses RS-20 to RS-25) | Tech lead | Before implement |
| DEC-F022-11 | A Relationship Owner cannot retry a partly saved link set | Product owner | G3 |
| DEC-F022-12 | Who may read return reason records (interim: nobody) | Compliance owner | Before G7 |
| DEC-F022-13 | A restarted draft copies discarded content and is numbered 1 (B6, against FR-019 and FR-017 wording) | Product owner | G3 |
| DEC-F022-02, -04, -08 | Pack version; approver personas; message wording | Tech lead; product owner | Before implement; G3 |
| PA-1 to PA-4 | Privacy questions. **PA-1 not decided**; interim `sensitive`, not masked | Compliance owner | G3 |
| OI-F022-01 | Relationship owner creates no position | Product owner | Before G7 |
| WVR-PERF-01 | Record of the 7 Dec owner rule still pending in `governance/decisions/` | Product owner | Record it |
| R-22-01, R-22-02 | Residual risks: real-store rules unconfirmed; Q8 classification freeze | Security lead; product owner | G3 |

Accepted in plan feedback 1, for the product owner to review: DEC-F022-01, -03, -07, Q7, Q8, A-09.

**For the approver to check**:
- `review/plan-feedback-1.md` says it was given under DLG-001, but `features_named` in `governance/decisions/agent-delegation.yaml` does not list F-022.
- The DEC-F016-CR09 record is not in this checkout; its conditions are applied as the feedback quotes them.

## 6. Changes since last approval

No G3 approval yet. Since the first G3 pack: the changes for plan feedback 1 (`review/impact.md`). `spec.md` is unchanged since G2.

## 7. Agent self-check

**Rules followed**: no human-owned file edited; no other feature's files edited; outside this folder only `docs/architecture/architecture.md` §15 and this pack. Nothing committed or pushed in this round.

**Checks run (Observed, 2026-12-08)**:
- `check_gate.py --gate G2` and `--baseline` passed.
- `check_residency.py` passed: 0 region problems, 12 unrecorded locations, none used by F-022.

**Not run**:
- Parse of the contract file: `pytest` is not installed and `python3 -c` needed a permission not granted. It was read through by eye; that read found and fixed four inline descriptions cut short by a comma. Run from the worktree root:
  `python3 -c "import yaml; yaml.safe_load(open('specs/022-issues-positions-and-message/contracts/issues-positions-bff.openapi.yaml'))"`
  This proves the YAML parses, not that it is valid OpenAPI.
- Spectral, `check_traceability.py`, build, test, lint, type check, Graph scope check. No code changed.

**Stop events**: none. **Injection suspects**: none.

## 8. Recommendation (the agent's, not a decision)

Run the parse, then the next review pass with E09, E04, E12, E13 and E14. Do not approve before E09.

Waiting for human decision on G3.
