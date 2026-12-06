Ready for review

# G3 pack — F-050 Design system and modern UI theme — prepared by agent for human review (revision 1)

Approver: architect (held by the product owner under WVR-001); security lead and compliance owner for the items
marked. `spec.md` is unchanged at this stage (`checklists/spec-changes.md`), so the G2 approval still covers it.

**The G3 approval record should carry the D14 confirmation (OI-F050-05)**: the compliance owner and security lead
confirm that the hover preview card (`view=card`) adds no new access path. The approver also decides OI-F050-03
(trust-strip wording for directory-synced people) and OI-F050-07 (palette sizes), and accepts or rejects CR-F050-01
to CR-F050-03.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/050-design-system-and-modern/spec.md` (unchanged; G2) | `4a1df4f60cc9304e05f4a019b52215b968aef0b0c0d4a600cdebc63d89d8358e` |
| `…/plan.md` | `70e7e881c8bdab168ec967a944ff895be364378b3fe464f769fd3828fd6e5b3e` |
| `…/research.md` | `0548c8b45ab32cad10eabe26e244a4c07182fb96d99d2ba708b3a609f3c2a436` |
| `…/data-model.md` | `e39b9fd1fb979799831a926946981d5aba7ff1d907e7c14eca4e73ca65b73abd` |
| `…/quickstart.md` | `fbe019e94831fcee257f0ff13453d3b502700ab97fcfaaa3c3dc4b493b23f971` |
| `…/contracts/trust-facts.openapi.yaml` | `8c8c6add27b870558f847c32b91af2c13a703543e129ccb1a40715dda3a4c715` |
| `…/contracts/design-tokens.schema.json` (2.0.0 proposed) | `b0c6991bd199605e72f852e5c8d1806ee2f448f7add9770e04e203c8620ce0e2` |
| `…/contracts/design-system-ui.md` | `da6be9776590fa4e8c08dc5dc6b0e974ab16e38f9133cdd364aa193ab829c81a` |
| `…/contracts/design-system-answer-key.schema.json` | `74bf4a47857dc31ed27026c6f339cb8e7e52082dfc1764ab713f1d1b7b6b61a3` |
| `…/contracts/style-guide-sample.schema.json` | `2b938c5e8e8e844ab42f0009b02cbf31323fb45e3df6562bc3ccae9127ebae7f` |
| `…/architecture/ADR-F050-01-three-token-tiers-in-one-package.md` | `0d3518be7f87de4f00837ba8511902c3a0756ecac5db02b3eb3f3eebfe8dc8ef` |
| `…/architecture/ADR-F050-02-trust-facts-worked-out-by-the-backend.md` | `fbc0fd5de29eb258b054c0279606469b2aeef08678ff8f21c710fea4fd796015` |
| `…/architecture/ADR-F050-03-preview-card-through-the-register-card-view.md` | `f3d18b96fcb26126877bfc36d825d6033ca6c74c04f67331993ba268d0a266e6` |
| `…/architecture/ADR-F050-04-families-as-framework-components-without-packages.md` | `edc262154216978ddacec701412a19256e5fb5d90d14b8a8318966343a5e827c` |
| `…/architecture/ADR-F050-05-style-guide-page-not-in-live-mode.md` | `89121332ad4b8e86cf4868231cd6df91ae4caaef90eac1281b77415953c8f390` |
| `…/architecture/CR-F050-01-token-contract-contrast-report-and-profile.md` | `e6760018ec26333078419fc5b28aa589b33ad8a6d16ea4a10488fa741c75cc0f` |
| `…/architecture/CR-F050-02-record-view-trust-facts-and-building-blocks.md` | `00a505d02cdac7a6e158c487b3ad384d906b7eda096c02a91864d2d9f2bd9030` |
| `…/architecture/CR-F050-03-register-views-trust-and-card-view.md` | `3696fe9c527531c9986efb00a73bf8700a57251f55c52c7bef662b8f7ba673c3` |
| `…/threat-model.md` (D04) | `9598136b42283af083a0b2b1ee642f8a16dc8619fc3ddc8b6c9a74efd2a0dc5d` |
| `…/nfr-verification-plan.md` (D05) | `f56a704e27854ea7e4744b7cf50615db3400de0020b572ebddd0bbbea7b2f7e2` |
| `…/test-strategy.md` (D07) | `5f97d926bef3a710f67ff8998209fe0623deccf2c407ff2c64cdb3f20ce556c2` |
| `…/connector-impact.md` (D11) | `6193f09503e4b0a1a2489cccc16a90e4795cca59a146b605d868c0fc0c6f4bb5` |
| `…/privacy-assessment.md` (D12) | `14316f993e32dbf65d5f5a412362e80f1e82464325c59d9916b0ac74bfbb2e8c` |
| `…/cost-model.md` (D13) | `c7ab0b4dfe5138abe3ee2901370eda0f54da036cda323c092f73ea5b96df4559` |
| `…/ring-fencing-residency.md` (D14) | `2169338ee5b0cbc6df85b157b115d15029a3a79318ccf4ce8a1a90b19c9cc1a5` |
| `…/checklists/open-items.md` | `705d85dc3d435624619f23cedd60640cda2193c7891e4c88ae3b27ff8a35910c` |
| `…/checklists/spec-changes.md` | `de0ff2a0304d6cb349a1d3b5df52eb17df5e4070fa1c50c7839e095075db5f40` |
| `…/checklists/requirements.md` | `d24f97658c42011c5200017067a9522ec74495cffd2965570fbc485067eae477` |
| `docs/architecture/architecture.md` (proposed change: §11) | `7f32cda9d8719ade472587d2d7e12ba8e2a9efc92b4d65108e8ef594db85541d` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary

- **Tokens in three tiers** in the one package; base tokens are never CSS variables, so no screen can use one. New
  semantic tokens (border, focus ring, avatar, 8 + 5 chart colours, type scale, 3 elevations, radii, spacing, motion,
  density). Token contract 2.0.0, contrast report 1.1.0 (every used pair × 3 sets × 2 densities), profile 1.4.0.
- **Trust strip**: every record view gains `trust`, worked out by the backend. **A-05 answered**: the ring fence does
  not reach the web app today; it stays on the server and is turned into a phrase from a backend-only `trustStrip`
  setting, with a fixed fallback.
- **Hover preview card**: `view=card` on F-014's existing person and organisation doors (3 store calls, same access
  decision and log, one 404 body).
- **Families** (people directory, work record, light social feed) and the ten impression patterns as F-013 framework
  components in plain CSS. **No new package**: charts, organisation chart, board and matrix drawn without libraries.
- **Applied to every merged screen** (F-010, F-013, F-014) with no behaviour change.
- **Style guide** at `/design-system`, lazy, only in `simulated` or `sandbox` mode, from a generated sample; adoption
  guide. **Pack 2.7.0** with the FR-050 cases and answer key.
- Zero new spend, no new service, door, table or field.

## 3. Constitution Check

All 20 principles mapped to gate controls in `plan.md`. No breach, no waiver. **Open, not passed**: P5 (contracts were
checked by reading only; no parser could run in this session; TS-01 parses them first), P7's D14 confirmation
(OI-F050-05, due at G3), P8's REG-004 (OI-F050-06).

## 4. Change requests on merged features (decide each)

| CR | Owner | Change | Additive? |
|---|---|---|---|
| CR-F050-01 | F-010 | Token contract 2.0.0 (major); contrast report 1.1.0; profile 1.4.0 with top-level backend-only `trustStrip` and new colour overrides | B, C additive; A major (only in-repo consumers) |
| CR-F050-02 | F-013 | `trust` required on `RecordView` (records-bff 1.1.0); building-blocks text | Yes for the only client (regenerated together) |
| CR-F050-03 | F-014 | `trust` on views and cards; optional `view=card` (register-bff 1.1.0); screens text | Yes |

## 5. Assumed defaults and agent decisions for the approver

| Item | Default applied | Owner |
|---|---|---|
| OI-F050-03 | Directory-synced person: "Not checked by a person" (truthful, most restrictive) | Product owner (G3) |
| DEC-F050-01 | Smallest target 32 × 32 CSS px in both densities (spec review pass 1 #1) | Product owner |
| DEC-F050-02 | Active `good`, Moved `cooling`, Left `steady` until F-025 (F-014's mapping) | Product owner |
| DEC-F050-03 to -08 | Band facts not repeated; build state on style guide only; style-guide board move does nothing; add-chip absent on real screens; Roles seen panel is the tab | Product owner |
| OI-F050-04 | Email quick action absent until a carrier is named | Product owner |
| P-01, P-02 | Built as D-01 (capitals) and D-02 (system fonts); open before G5 | Product owner |

Every spec-review "worth fixing" item the G2 record asked the plan to carry is resolved in research R-14.

## 6. Checks run in this session

| Check | Result |
|---|---|
| `check_gate.py --gate G2` | GATE CHECK PASSED (**Observed**) |
| `check_gate.py --baseline` | GATE CHECK PASSED (**Observed**) |
| Contract parse, contrast of proposed colours | **not run** — script runs needed a permission this session did not have; TS-01 and TS-03 run them first |
| build, test, lint, type check, scan | not run (plan stage; no code changed) |

## 7. Risks

- Proposed new colour values are hand-checked only; a failing value is changed at the first build task, never kept.
- Token contract 2.0.0 is a major change; F-027 must read 2.0.0.
- Themed merged components may need test-locator changes; the rule is "locators only, no assertion change", listed
  for the G5 reviewer (TS-17).

## 8. Recommended next step

Run `/speckit.checklist`, then decide G3.

Waiting for human decision on G3.
