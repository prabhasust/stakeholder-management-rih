Ready for review

# G3 pack — F-022 Issues, positions and message library — prepared by agent for human review

Approver: architect (held by the product owner under WVR-001); the security lead for ADR-F022-02, -03, -05 and
CR-F022-01; the compliance owner for D12 (PA-1 to PA-3) and D14. `spec.md` is **not** changed at this stage.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/022-issues-positions-and-message/spec.md` (unchanged, G2) | `a09a91dedfbfdc4e9550de26e92871979bafeef0e30691ad22d8dbe236fe2b78` |
| `…/plan.md` | `83958775f0a03be83bf29dfd559fa5261d143373eb7db0fca7c4e90fe8776045` |
| `…/research.md` | `ac71fc41f21b6ab6ed8455ed7ca55c46df672b64e102d3b5a5c63289b98a3bcc` |
| `…/data-model.md` | `f7ce639e695f508d43155b18d0219770af6921ec347cc054645c02375e766d61` |
| `…/quickstart.md` | `06996d4f76741700d80a81ac59217564113f939d9227fe89dfdf7eae47769854` |
| `…/contracts/issues-positions-bff.openapi.yaml` | `14bdb6edbb125bb2a37733fd67bf22690d05a038cd26cd0e779fba54fd276f03` |
| `…/contracts/record-store-delta.md` (D11 / D15 delta) | `704c6599c7dacbedaf7a7579b6cdfb4e46a303c778fb61abbca24f4bb2471a21` |
| `…/contracts/message-library-answer-key.schema.json` | `2ea20a0d08e43dbbe571bd9598e8cbf63a46a00ac34b11f0d5c138dcbc577a4f` |
| `…/contracts/issues-positions-ui.md` | `88d07c7569371f9233c3cb690cb2df00c0c5ae0f3113118ea8d2d62beaca79a5` |
| `…/architecture/ADR-F022-01-versions-hold-draft-work.md` | `d4949e22c5612c874d081aad51b6f02203c4f4bdb28c74c51d1862b622626d1c` |
| `…/architecture/ADR-F022-02-draft-audience-in-the-store.md` | `d1d0069211ffee0f59eb83ef8bf71408632874a9cabb2c6e086834d478280900` |
| `…/architecture/ADR-F022-03-blind-actions-as-bound-store-actions.md` | `26d5c37e0ed6835cef296e737f5f46e4501429bc9aeb3d3ccbee603fd5238049` |
| `…/architecture/ADR-F022-04-approval-as-one-change-set.md` | `fc22fa4a344fca09689b5bd7788938e17af389bbec3599de7f12f6ad4e4dcf3d` |
| `…/architecture/ADR-F022-05-narrowed-approval-rights.md` | `5662d3dfb736dd83c96f4addf4c99064ba370404e595625fea45efa81591de6d` |
| `…/architecture/change-requests.md` (CR-F022-01 to -10) | `42fdea9b4099ecb9db119f7da4b95d2c41cc0ba8fec3a1845067c08f28f1fc0a` |
| `…/threat-model.md` (D04) | `126368d71ef87726c5150856176603df6e9c92336fda8df6864aa72d54fd2c48` |
| `…/nfr-verification-plan.md` (D05) | `6dfa2a6353053e849a1d399ea110a49915325ca6aa1a7860977a064bd34e6d2d` |
| `…/test-strategy.md` (D07) | `15e0821029397137905c0f0d4edd7d8f4c96f5ff31f7bdfd2c911b932729eaa3` |
| `…/privacy-assessment.md` (D12) | `19cf1123bead4dd93936ccf47f37721d19adb372ca4fb7793568bd41492c0e7a` |
| `…/cost-model.md` (D13) | `f38be4718531056d2fd9826cd0f6430b99de6f14179344a0dc99a5f6be3512b0` |
| `…/ring-fencing-residency.md` (D14) | `48e6c196542d7d8b7c0626fc91f27d53a22e9be802898a3cbda829f9069e8e68` |
| `…/checklists/spec-changes.md` | `09be96b2cb572c25cac74a1312412539c921d86f3ac8412df5cc8252b1a282e4` |
| `docs/architecture/architecture.md` (proposed change: §15) | `1ffdb3f36e689c093e6559c748799c0b23d55e5a1690a6cdd964e7868f186f77` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary in five lines

1. Issues and the message library are designed as 25 backend doors and 4 screens over the existing Dataverse tables. The doors are in `contracts/issues-positions-bff.openapi.yaml`. No new package, table, service or licence is added.
2. Basic approval by one named approver: submit, then approve or return. Every author is barred from approving. An approval is one all-or-nothing change set, checked against a fingerprint of the submitted content (ADR-F022-04).
3. Draft privacy holds on every route, existing ones included. Each open version carries an audience that the store enforces as the signed-in user (mock rule RS-20), and F-006 re-checks it. Draft work never touches the public position row (ADR-F022-01, -02).
4. Two actions bound to the position run in the store as the user: the "change in progress" check and the S&E Lead's blind discard. No service identity reads or writes a business record (ADR-F022-03).
5. Ten change requests to earlier features (F-005, F-006, F-010, F-013, F-014, F-019/F-028, F-043, F-048) carry the narrowed rights, new fields, mock rules RS-20 to RS-24, SCK-07, the record-page state of play, showcase step 7 and the pack extension.

## 3. Trace coverage

- **Covered**: FR-001 to FR-038, NFR-001 to NFR-004 and SC-001 to SC-012. Each has a design element and at least one named test (`plan.md` "Requirement-to-design map"; `test-strategy.md`).
- **Missing**: none.
- **Partly covered**:
  - NFR-001 runs as quick checks only. The load runs happen in the end-to-end pass before F-036 (WVR-PERF-01).
  - Sandbox proof of the store rules waits on DEC-F022-05.
- `check_traceability.py` was **not run** at this stage. GTE-SPEC-02 is checked at G4.

## 4. Review results

**No E-review has run on this plan.** These reviews are the coordinator's to arrange; a builder does not arrange its own review:

- E02/E03 architecture and threat model
- E04 NFR plan
- E06 test-first and readability
- E09 AI-source rule and WVR-002 content
- E12 connectors and mocks
- E13 ring-fencing and privacy
- E14 cost

Critical and High findings: none known, because no review has run.

## 5. Assumptions and open questions

| ID | Item | Owner | Due |
|---|---|---|---|
| DEC-F022-01 | Pass-3 readings: Q8 effects; sc. 18 changes go into the open Draft; "every version Discarded" (`plan.md` "G2 carry-ins") | Product owner | G3 |
| DEC-F022-02 | Pack version: next free minor at rebase (2.11.0 if free) | Tech lead | Before implement |
| DEC-F022-03 | New problem type `refused` (409) with reasons, added to F-006's Problem schema | Architect | G3 |
| DEC-F022-04 | Approver personas: the two seeded ones, plus a third only if needed | Tech lead | Before implement |
| DEC-F022-05 | **[Confirm]** Dataverse mechanism for RS-20 to RS-24 and the bound actions; refused outside simulated mode until confirmed | Architect; security lead | Before the first sandbox run |
| DEC-F022-06 | Contract lint and parse **not run** (Spectral not installed; parse permission not granted); first implement task T-CTR-01 | Tech lead | First implement task; G5 |
| DEC-F022-07 | Data classes of the new fields | Compliance owner | G3 |
| DEC-F022-08, -09 | Message wording; input limits | Product owner; tech lead | G3 |
| OI-F022-01 | Relationship owner creates no position | Product owner | Before G7 |
| WVR-PERF-01 | Record of the 7 Dec owner rule still pending in `governance/decisions/` | Product owner | Record it |
| PA-1 to PA-3 | Privacy questions (REG-003, REG-004, classes) | Compliance owner | G3 |
| R-22-01, R-22-02 | Residual risks: real-store rules unconfirmed; Q8 classification freeze | Security lead; product owner | G3 (accept or not) |

## 6. Changes since last approval

None. This is the first G3 pack. `spec.md` is unchanged since G2 (`checklists/spec-changes.md`).

## 7. Agent self-check

**Rules followed**:
- No human-owned file was edited: `spec.md`, governance and `AGENTS.md` were not touched.
- No other feature's files were edited. Their changes are change requests.
- Only `docs/architecture/architecture.md` §15 was added outside this feature's folder, and P17 and `prompts/plan-context.md` require it.

**Checks run (Observed, 2026-12-08)**:
- `check_gate.py --gate G2` passed.
- `check_gate.py --baseline` passed.
- `check_residency.py` passed: 0 region problems, 12 unrecorded locations, none used by F-022.

**Not run**:
- `.specify/scripts/bash/setup-plan.sh` needed a permission not granted. Its only step, copying the plan template, was done by hand.
- The YAML/JSON parse of the new contracts was not run (permission not granted).
- Spectral, `check_traceability.py`, build, test, lint and type check were not run. No code was changed at this stage.

**Observations to note**:
- The memory hint for owner screen patterns named a `design-system.md` that does not exist in this checkout. The UI contract cites F-050 instead.

**Stop events**: none. **Injection suspects**: none.

## 8. Recommendation (the agent's, not a decision)

Run `/speckit.checklist`, and arrange the E-reviews listed in §4, before deciding.

The plan is ready for review with three conditions:
- DEC-F022-05 must stay open, and the new store operations stay refused outside simulated mode, until a person confirms the Dataverse mechanism.
- DEC-F022-06: the first implement task parses every new contract file.
- The product owner confirms DEC-F022-01.

Waiting for human decision on G3.
