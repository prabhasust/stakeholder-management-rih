Ready for review

# G3 pack — F-051 Design system families for work items and the feed — prepared by agent for human review (revision 1)

Approver: architect (held by the product owner under WVR-001), with the security lead and compliance owner for the items marked. `spec.md` is unchanged at this stage (`checklists/spec-changes.md`), so the G2 approval still covers it.

**The G3 approval record should carry**:
- the D14 confirmation (OI-F051-04);
- the REG-004 call (OI-F051-05);
- acceptance or rejection of CR-F051-01 to CR-F051-03;
- acknowledgement that the board (FR-004) and the risk matrix (FR-005) move to F-021 and F-023 (`review/moved-out.md`, G2 condition 1). The estimate is 42 tasks with them and 38 without.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/051-design-system-families-for/spec.md` (unchanged; G2) | `e8e1218eda3dca3c2985d77f6b281eafe2c31d8a24507ec7167e6af5d8008dce` |
| `…/plan.md` | `37a656a571dd582f32c73a228650bfc74178761247c95251104f4a5f0dcd4c6f` |
| `…/research.md` | `ff2ecaf32d309bd088ed69f3717da85ecb4744eba3b4e801345435d20f01fd32` |
| `…/data-model.md` | `e39ada1ce639b5eea780797c1819e95e151241da3f62cb09f3656cc4518eb71c` |
| `…/quickstart.md` | `8f2adcf09a730a1d95c5e985ce6dc14de45626bd529a3b1d4d1829897efa2bce` |
| `…/contracts/families-ui.md` | `41afadbb81583d4a3452df70d7238e666a2708f8208057ac41822d945fb1218b` |
| `…/contracts/families-answer-key.schema.json` | `77b97a706bd954f4f3601da3853a5565a67de667530b37eed96f423586e755b6` |
| `…/contracts/families-sample.schema.json` | `9ee9351517338f55058f92e8ae5197424bafddb0912fd18aa62d1c7dfd678085` |
| `…/architecture/ADR-F051-01-home-cards-and-header-controls-as-framework-registries.md` | `1dd3482b98f95d7205a45a9eb6cc4f55dc871d02277e8d73c2add97ea5c15dfe` |
| `…/architecture/ADR-F051-02-sentence-case-and-type-roles-as-tokens.md` | `188203e61393b9426099fb34580917448576f5d2e357243422ea5f23fcb40be2` |
| `…/architecture/CR-F051-01-token-contract-2-1-0.md` | `23e25b6cbab946029b94c2cbe78aabe38259584d730140ae0b7957e1dfd85ab7` |
| `…/architecture/CR-F051-02-shell-ui-header-home-sign-in-command-bar.md` | `ad5963c08c1e67e106633765601ae3e3f00a104005390681d7b5db4b9365f396` |
| `…/architecture/CR-F051-03-building-blocks-home-cards-and-families.md` | `da6983742f3d45faec10b743c7fba9bc346f0aab0fffd2773e1d0498eef137ee` |
| `…/threat-model.md` (D04) | `8284f5e094e53406dd859bcd52699df709fa836fc6efdc31db8146e4b93671af` |
| `…/nfr-verification-plan.md` (D05) | `1591331c334fdf01cd7e4e1de15d171eabb5125d9abb8ea216d50718d1900efb` |
| `…/test-strategy.md` (D07) | `6f4d5416aabcb05307d4bbef02cf99c70a6ebcf933d5a1f23a628110dcde97e7` |
| `…/connector-impact.md` (D11) | `11dcf551e9e41649fa69ad04a94f4c525913fa6f06aec495aabbdfe021460b30` |
| `…/privacy-assessment.md` (D12) | `84ccde4dc357e38695d39f4c4f31aef5fc83b6916068bf0be09c9a3c4b7c3186` |
| `…/cost-model.md` (D13) | `e05841a2f25f77277e3f0681fb20dd9bf31202feeae88bba9b8a96b5574ddf2b` |
| `…/ring-fencing-residency.md` (D14) | `e0540aa7d194b3042a772b37758affe18f78653592c94ca03d478b01b9bccc6e` |
| `…/checklists/open-items.md` | `d768ba9b568ecb7235d49528a777761572b7ee4da4ab5f35f2fcdd708814776c` |
| `…/checklists/spec-changes.md` | `29d933215cbc5a0757fabc3d7808ae7d2bde3209b74587648d5d19f6263d0f80` |
| `…/checklists/requirements.md` | `b9623a64d29f2f2e218f3dcc3656903100d5392b6cee790505295e8028f15de3` |
| `…/review/moved-out.md` | `3c234ef412b19d9668cbac8e9a5ca8edebb1bd9ee1d63c3d74d334df26b26296` |
| `docs/architecture/architecture.md` (proposed change: §14) | `406eb5548f4d6a21e4639915b4af173f3a8957d4dc1028671ce90633616e8c73` |

These hashes are **Observed**: `check_gate.py --hash` was run on the files as they are now. The pack itself is not hashed.

## 2. Summary

- **Story 0 is built first, then the build stops** (FR-045). It brings:
  - sentence case and type-role tokens (ADR-F051-02; token contract 2.1.0, CR-F051-01);
  - a slim header with a token-built product mark, a search entry and an initials-avatar menu;
  - Ask and the capture inbox count, shown only when F-028 and F-018 register them; no notifications control;
  - collapsible navigation groups;
  - a sign-in card;
  - "My work" Home: greeting, tiles for registered pages, three rows filled only by registered Home cards (ADR-F051-01), and a help strip.

  Screenshots of 4 screens × 3 sets are compared against the listed visible changes V1 to V9, with no pixel threshold (G2 condition 2).
- **Work-record family**: header highlights, related lists, the saved-views place, the quick-view drawer through the existing F-013 and F-014 doors, and one `pinOrder`.
- **Feed family**: card, captured item, system entry, "Noted" and "Follow", the composer with the BRU-14 reminder, notes, and `feedPreviewText` (the one preview and notification text builder). F-050's `ConversationList` is re-exported, not copied.
- **Command bar**: F-010's palette is grown into "Search and create", with the groups Pages, This record and Create, opened by Ctrl+K or Cmd+K. The Ask pane frame stays absent until F-028 registers it.
- **Proof and pack**: contrast, token use, accessibility, performance, screenshots, scans, refused cases, and the `FAM-*` pack cases, answer key and sample.
- **What is not added**: no package, service, licence, door, table, field or backend change. The cost is zero.

## 3. Constitution Check

All of P1 to P20 are mapped to their gate controls in `plan.md`.

**Open, not passed**:
- **P5**: the contracts are not machine-parsed yet. I had no permission to run a parser in this session. TS-01 is the first task of phases 1 and 2.
- **P7**: the D14 confirmation (OI-F051-04).
- **P8**: REG-004 (OI-F051-05).

**Source conflict raised under A4, not settled by the agent (OI-F051-01)**: FS §9.2 ("Capitals, as on the site"), §9.5 and S1 ("LOG AN INTERACTION") disagree with FR-032 (owner P-01, sentence case). The plan follows the G2-approved spec. Reversing it is one token value. The product owner and the baseline owner decide by G5.

## 4. Change requests on merged features (decide each)

| CR | Changes | Effect |
|---|---|---|
| CR-F051-01 | F-050 token contract 2.0.0 → 2.1.0 | Case tokens become `none`; type roles, mark, Home and feed tokens added; `SAFE_VALUE` becomes `^none$`; no new overridable token |
| CR-F051-02 | F-010 `shell-ui.md` | Header, avatar menu, the palette renamed "Search and create" with groups and Cmd+K, group disclosure, Home replaced, sign-in card, Ask pane frame. Three to four tests change mechanically, listed in the CR with no access assertion changed |
| CR-F051-03 | F-013 `building-blocks-ui.md` | Additive only: Home card registry, `pinOrder`, the families, and the `feedPreviewText` rule |

## 5. Assumed defaults and agent decisions for the approver

| Item | What I chose and why |
|---|---|
| Board and matrix moved out (DEC-F051-01) | 42 tasks is more than 40. F-021 and F-023 have not agreed yet, so OI-F051-02 asks the roadmap owner to add the scope to their briefs |
| Drawer key facts = header highlights (DEC-F051-08) | The spec review found "key facts" undefined. One definition answers it |
| `isClosed` from the owning feature (DEC-F051-09) | Cancelled commitments are F-021's call |
| `feedPreviewText` (DEC-F051-10) | Notification text is F-032's, but must not leak opinion |
| Product mark keeps `data-testid="shell-logo"` and the accessible name (DEC-F051-03) | So the F-010 tests still find it |
| Pack version: next free minor (OI-F051-06) | Order coordinated under DLG-001 |
| All spec-review "worth fixing" items | Answered in research R-17 |

## 6. Checks run in this session

| Check | Result |
|---|---|
| `check_gate.py --feature 051 --gate G2` | **Observed**: GATE CHECK PASSED |
| `check_gate.py --baseline` | **Observed**: GATE CHECK PASSED |
| `check_gate.py --hash` (section 1) | **Observed** |
| Contract parsing (JSON, `$ref`) | **not run**: no permission to run a parser in this session (OI-F051-03) |
| build, test, lint, type check, scan | n/a at plan stage (no code changed) |

## 7. Risks

- The FS §9.2 conflict may be decided against sentence case. Mitigation: reversing it is one token value.
- F-021 and F-023 might not take the board and the matrix. Mitigation: `review/moved-out.md` holds the full list, and F-051 keeps the shared parts (pinned order, header) that they will build on.
- The mocks' access rules are an early warning only. Evidence that the drawer and feed respect access comes from sandbox mode, which a person runs.

## 8. Recommended next step

Run `/speckit.checklist`, then approve or reject G3. After G3, `/speckit.tasks` writes phase 1 as Story 0 alone, ending in the stop for the coordinator's screenshot review.

Waiting for human decision on G3.
