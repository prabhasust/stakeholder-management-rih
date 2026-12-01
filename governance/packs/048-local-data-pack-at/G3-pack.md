Ready for review

# G3 pack — F-048 Local Data Pack at Full Size and Name Screening — regenerated after plan feedback 1

This pack replaces the first G3 pack. It follows the product owner's decisions of 2026-12-01 (`specs/048-local-data-pack-at/review/plan-feedback-1.md`). The spec changed, so the G2 approval is stale and the spec is re-approved at this gate. Two changes only a person can make remain (§5, OPEN-01 and OPEN-02); neither blocks the review.

## 1. What you are approving

SHA-256 of each file as it is now (**Observed**: `shasum -a 256`, this session, after the last edit). The spec is listed first because it is re-approved here; the G2 hash was `91ec749c8a5c725df3cd9f641dbf32f8e57864cb32239c848b95eb0b65f12d6f`.

| File | SHA-256 |
|---|---|
| `specs/048-local-data-pack-at/spec.md` (re-approved at this gate) | `f53cef76efd62d52251c49e5bb1ab665470cf7af28857c8d0b4ec42eb0f22533` |
| `specs/048-local-data-pack-at/plan.md` | `b6d74cde11a733da4dce496b3f46ff66c08100ca0e01d666be0b0bbc54ac1432` |
| `specs/048-local-data-pack-at/research.md` | `821e9951fb94782bbbe4198ae4014a20a41f92fcdd3c006f9084e790a49cfac0` |
| `specs/048-local-data-pack-at/data-model.md` | `c1361599b77ee0e85e73f3adb4c8e42189c0dcb9bb9587082d212c3182e965eb` |
| `specs/048-local-data-pack-at/quickstart.md` | `11383097e82e82a9e7945e92387ab093fd1428b79660051f0b2e77ecca2d753e` |
| `specs/048-local-data-pack-at/contracts/local-pack.schema.json` | `85d39e09b3ea6898bad59d9c462de0c1fbfdcc9dda606e82c17ad1240d539adf` |
| `specs/048-local-data-pack-at/contracts/plants.schema.json` | `8a5aa59c99718b38ce570930c72a5cd7e6c624bae6a1e7b128f72d9b777247c3` |
| `specs/048-local-data-pack-at/contracts/required-values.schema.json` | `5673f57dae7cb3f92df6f0d2831060e9b1fa25b8f09f530d7f79ac07439278b9` |
| `specs/048-local-data-pack-at/contracts/reconciliation-result.schema.json` | `db7311c744ad4327eb830e3e748fec95a3026d34d1f9d0e654728fb72a7d6197` |
| `specs/048-local-data-pack-at/contracts/office-holder-list-format.md` | `a8969654bb08c259f1d63770260fff34f4e2d7b904f23cf9893bb30cd09d0eae` |
| `specs/048-local-data-pack-at/contracts/name-screen-report.md` | `f5a22f1c85c5a088b5b92fba944ea3db9c5a4bf584c60215cc463b9ac45516cc` |
| `specs/048-local-data-pack-at/contracts/generator-cli.md` | `ec05dca1df032df1be2a190e0f1b6ad33907c6ba45193c481e82d53b4373e4ad` |
| `specs/048-local-data-pack-at/architecture/ADR-F048-01-successor-pack-contract.md` | `a634baf12891df0c8a4c4d6608e669e7ae602daa2f99136d358a42ea69d86af4` |
| `specs/048-local-data-pack-at/architecture/ADR-F048-02-seed-routing.md` | `ed8107004533ab2bae046f417989e441c06a554732f7a71308ee51b12fa8b6b2` |
| `specs/048-local-data-pack-at/architecture/ADR-F048-03-independent-reconciliation.md` | `ba9645c27d888c61456408d11e186edee73fbb8e9eca383497035902a2b56095` |
| `specs/048-local-data-pack-at/architecture/ADR-F048-04-screening-probes.md` | `e63cbc2d7697ef36713a4c562f071accfd3ef9929055baed173d2c4b434f7265` |
| `specs/048-local-data-pack-at/architecture/CR-F048-01-pack-contract-and-seed-routing.md` | `0d1b0fbc64d025ba76ed04b2d55176925be1dd7b3d8a2e8dd96dae50ddea78b1` |
| `specs/048-local-data-pack-at/threat-model.md` | `555a8f953f7d30e408376dcf7f1f95c135828723c163ee26f7c4c41dde4fa43b` |
| `specs/048-local-data-pack-at/test-strategy.md` | `6cd4773b38178992654923afe7f6cdfecadc75ceeb92c166c318355b8818a4ea` |
| `specs/048-local-data-pack-at/nfr-verification-plan.md` | `2ef415d79cfeee7a28110cbe8be94874837de6e4d49ad92269941d8f57cf7ab7` |
| `specs/048-local-data-pack-at/cost-model.md` | `cb4c7b154fdbe7d4e3b4f9e296258a07ba81abc484e516c9a6add40fc882b509` |
| `specs/048-local-data-pack-at/privacy-assessment.md` | `20b91ec074b8337aa979e1613ed842d2972eebd24a8bd8fb1d06aca79138522d` |
| `specs/048-local-data-pack-at/ring-fencing-residency.md` | `a45570e1d7da210ca03c0ff325a528c95563799e3f1ac0e668a3a668f91c51d6` |
| `specs/048-local-data-pack-at/connector-seed-specifications.md` | `c5f9ab8ababa4c0fd23b61f73e3be2905a1cebf8bfd13d7a8917732c7bcd8d88` |
| `specs/048-local-data-pack-at/checklists/requirements-review.md` | `4bc8ef4c947c4a9e910c530a2618ac96218f7b74c5516a7f8c5523e97715495f` |
| `specs/048-local-data-pack-at/checklists/open-items.md` | `4167dae5738de6ff717c559c6344cd577186f62fe78fc736b06cd7575087d8c5` |
| `specs/048-local-data-pack-at/checklists/spec-changes.md` | `47d6c9e9dc4c7c545fc8b6d384c902d3aaf8875fe45d7749e6fb75259931ec72` |
| `specs/048-local-data-pack-at/review/impact.md` | `1a72b6d5b1ee22b51aa5f3c2f2e6e8cdd00c9cbba5b7e6bf2416ab83b4fa77a3` |
| `docs/architecture/architecture.md` (proposed change) | `a3b1f8656c8849d2903098751b6122de99d6324237850e613c404c51fca31b51` |

`cost-model.md`, `nfr-verification-plan.md`, ADR-F048-03 and ADR-F048-04 carry only the spec-hash change. ADR-F048-02 changes only its status line. `connector-seed-specifications.md`, CR-F048-01 and the three schemas other than `local-pack.schema.json` are unchanged. All are listed so the approver can check the hashes.

## 2. Summary in five lines

- The plan extends the F-003 generator in place to build the SDS §9.1 Local pack: 10 organisations, 40 government people, 12 Evoenergy accounts (8 of them engagers), 150 interactions, 500 links, 20 commitments, every §9.6 plant at its exact count, and 48 fault fixtures. It adds no package, service, loader or runtime.
- Name screening replaces F-003's stub: exact matches, partial forms 1 to 4 and both collision kinds, in any organisation. Committed probes make every test-list build hit every case. Every background group in the name lists holds at least 100 given and 200 family names, a counted test.
- A supplied list is held in memory only, refused in the pipeline and anywhere inside a git checkout (symbolic links resolved first), and its outputs go outside the checkout. Its report carries one total of rejections and no count for each form. An old list gives a warning with a date and an age. Every pack records the kind of list and none can say it is cleared.
- One table of required values feeds a reconciliation that is independent of the generator's plan (ADR-F048-03). The shape thresholds are approved: top quarter of 8 engagers hold at least 45%, at least 2 hold at most 2%, year-end rate at most 20% of the average, stakeholder rules coarse at Local size.
- Three F-003 behaviours change through ADRs and CR-F048-01: pack contract 2.0.0, seed routing and screening probes. DEC-02 and DEC-03 are accepted.

## 3. Trace coverage

- **Inferred** (read by the author): `plan.md` §Requirement-to-design map gives FR-001 to FR-020, NFR-001 and NFR-002 each a design element and a test (TS-01 to TS-24, NV-01, NV-02). SC-001 to SC-007 are mapped in `test-strategy.md`.
- **Not run**: `check_traceability.py`, which supports only the tasks, implement and converge stages.
- **Out of scope, unchanged from G2**: IT-109 and IT-101 for every mock (F-036); IT-119 refusal (F-029); OI-01 (F-036).

## 4. Review results

- **Observed**: `jq empty` parses all four `.json` contracts (this session).
- **Observed**: the requirements checklist has 47 items, 47 ticked and 0 open (`grep` count, this session).
- **Inferred**: every FR and NFR the feedback touched is now stated the same way in the spec, plan, data model, contracts and tests; a search for the old spec hash `91ec749c8a5c` leaves only history (the G2 pack, the two review reports, the spec-changes note and the plan header's "was" reference).
- **Not run**: `check_gate.py --gate G3` and the independent E-reviews of this revision. The first review (`reviews/plan-review.md`, pass 1, one blocking finding and five items under Worth fixing) is answered in §6.
- **Not run**: the five repository checks (build, test, lint, type check, scan). The plan stage writes no code.

## 5. Decisions recorded, and what is still open

Decisions by the product owner, who also holds the tech lead, test lead, architect, security lead and compliance owner roles under WVR-001, 2026-12-01. Each is in `plan.md` §Decisions recorded with owner and date.

| ID | Outcome |
|---|---|
| DEC-01 | Yes: WVR-002 covers the static content F-048 writes. Same controls; no client sees the content before F-036 |
| DEC-02, DEC-03 | Accepted (pack contract 2.0.0; seed routing) |
| DEC-04 | Approved with E = 8, top quarter at least 45%, at least 2 engagers at most 2%, year-end at most 20%, the stakeholder rules as proposed |
| DEC-05 | Option A: a supplied-list build runs on an Australian machine only (review-only control) |
| DEC-06 | Option A: F-048 refuses a different pack version; the loader change goes to F-036 |
| DEC-07 | Carried to F-036 |
| DEC-08, DEC-09 | Accepted (F-048 adds the name lists; `output-inside-checkout` refusal) |
| DEC-10 | Own privacy entry for real-name screening, not in force in this build; F-003 assessment updated as drafted |
| DEC-11 | Glossary terms accepted; the glossary change is OPEN-01 |
| DEC-12 | Accepted, with a minimum name pool per background group (100 given, 200 family names; limit stays 25) |
| DEC-13 | CHK001 option A: FR-014 and FR-015 amended |
| DEC-14 | A-02 as written; warning for an old list |
| DEC-15, DEC-16 | E = 8 of 12; year-end rate at most 20% |
| DEC-17 | One total of rejections in a supplied-list report |

**For a person to do (not blocking this review):**

| ID | What | By when |
|---|---|---|
| OPEN-01 | Add the DEC-11 terms to `governance/harness/glossary.yaml` (human-owned) | Before G5 |
| OPEN-02 | Amend `governance/decisions/WVR-002-build-time-ai-writer.md` on the base branch to name F-048. This checkout still holds the F-003-only text | Before the first static-content task |

**Still open, because feedback 1 did not cover them:**

| ID | Item | Agent recommendation | Owner |
|---|---|---|---|
| DEC-18 | Default age for the list-age warning when the data designer gives none (P-PL-09) | 365 days | Product owner, data designer |
| A-PL-01 | Year-end windows use `calendarAnchorT` 2026-12-01; SDS §16 D16 is open | Accept | Product owner |
| A-PL-02 | Pipelines are GitHub Actions or Azure Pipelines (`CI`, `GITHUB_ACTIONS`, `TF_BUILD`) | Accept | Tech lead |
| OI-01 | Inference of rejected candidates by comparing builds | Stays open to F-036; the one-total report reduces it but does not close it | Product owner |

The security lead and compliance owner residual risks (TM-F048-08 for a very short list's identifier, TM-F048-09, LT-F048-02) are in `threat-model.md` §Residual risk. REG-003 and REG-004 applicability stays with the owner before a supplied list is first used.

## 6. Changes since the first G3 pack, and the review items

**Review blocking item** (`reviews/plan-review.md`): the plan had no decision row for CHK001. Fixed: DEC-13 decides it (option A), the spec is amended, and rows now exist for CHK008 and CHK029 (DEC-14), CHK013 to CHK015 (DEC-15, DEC-16, DEC-04), CHK022 (DEC-12), A-02 (DEC-14), A-PL-01, A-PL-02 and DEC-18. The stand-in tests no longer depend on an open decision.

**Review "Worth fixing" items:**

| Item | Where fixed |
|---|---|
| Spec hash changed after G2 | Plan header and every Sources table cite `f53cef76efd6`; `checklists/spec-changes.md` lists every edit |
| `E` and thresholds | `E` = 8 (DEC-15); thresholds in research R6 and data-model §1.10 |
| Minimum name pool | data-model §2 rule 8; TS-24; DEC-12 |
| Supplied-list report: counts per form or one total | One total (DEC-17); schema, report contract, threat model and TS-18 updated |
| Symbolic links in the checkout check | Resolved first: research R10, `generator-cli.md`, `office-holder-list-format.md`, TM-F048-02, TS-20 includes a link from outside into a checkout |
| Every open item has a row in the decisions table | `plan.md` §Decisions recorded and §Still open |

**Also changed:** the F-004 dependency note (`plan.md` §Cross-feature dependencies); `privacy-assessment.md` §9 and §10; ADR-F048-01 and ADR-F048-02 marked accepted; two new tests, TS-23 (list-age warning) and TS-24 (name pool); `docs/architecture/architecture.md` sequence 3 and the DEC-05 row, and its source hashes.

## 7. Agent self-check

- **Followed:** A1, A4 and A6, `prompts/apply-feedback.md` and the plan items of `prompts/author-self-check.md`.
- **No human-owned file edited:** this round wrote only under `specs/048-local-data-pack-at/`, to `docs/architecture/architecture.md` and to this pack. `governance/harness/glossary.yaml` and the WVR-002 file were not touched (OPEN-01, OPEN-02).
- **Skipped:** no agent context file was updated.
- **Stop events:** none. The gate check was not run first, as `prompts/apply-feedback.md` says.
- **INJECTION-SUSPECT:** none.

## 8. Recommendation

**Agent's recommendation, not a decision:** have the independent reviewer read this revision. Then decide DEC-18, A-PL-01 and A-PL-02, confirm OPEN-02 is done on the base branch before any static content is written, and approve G3, re-approving the spec at the same time. OPEN-01 must be done before G5.

Waiting for human decision on G3.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/review/plan-feedback-1.md` | Plan feedback 1 | `e65be5154cf5` |
| `specs/048-local-data-pack-at/reviews/plan-review.md` | Pass 1 | `72496b6e6c33` |
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 2026-12-01 | `8becd454d0de` |
