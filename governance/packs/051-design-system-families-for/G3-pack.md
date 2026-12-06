Ready for review

# G3 pack — F-051 Theme across every screen — prepared by agent for human review (revision 2, after plan feedback 1)

Approver: architect (held by the product owner under WVR-001), with the security lead and compliance owner for the items marked. **`spec.md` changed in this round** (`checklists/spec-changes.md`), so the coordinator re-approves G2 first; this plan follows the revised spec.

**The G3 approval record should carry**:
- acceptance or rejection of ADR-F051-01 to ADR-F051-03 and CR-F051-01 to CR-F051-04 (the new count read is ADR-F051-03 and CR-F051-04);
- acknowledgement that the family stories moved out (`review/moved-out.md`);
- acknowledgement that D14 (OI-F051-04) and REG-004 (OI-F051-05) are interim defaults ("confirmed", "not engaged") for the compliance owner at **G5**, as plan feedback 1 directs;
- DEC-F051-14 (the counting method) stays open with the tech lead for G4.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/051-design-system-families-for/spec.md` (revised; G2 to be re-approved) | `4c5c8f30f3dc3cc4e612359c8e77cbc27dcf8160d50f4e330ccc1a7978c62e7a` |
| `…/design/target.html` (acceptance picture) | `e8b004dd6bbc84d6e217063e9d6f60d01c7932c040486760ff26d089c3a73971` |
| `…/plan.md` | `bff9bf7b4f57418744985d71bec0ac0ee5d6d23ccc24115c9ec4b455af3fbe47` |
| `…/research.md` | `ed77bef600e86a8d9b79b5cf1005089f057c95cec99cd3c0298aa24f362f8612` |
| `…/data-model.md` | `ed899f90d84930a7f6cd861a4f2806d814bae459981c47fdfab1ac22ce71c6ce` |
| `…/quickstart.md` | `bfdd2d05e03ba0c93a5f68ee32c4b67083ab5aa65ed29b71fce2897e5406a77f` |
| `…/contracts/families-ui.md` | `75d60963c62d7184ed716ac61c55eadd57aa543350c9c417cffa1a8c98c4ea95` |
| `…/contracts/families-answer-key.schema.json` | `4733b450a69d7271c33f51165872ca94c83e40ae4e0b3d872287261dfe9e7405` |
| `…/contracts/families-sample.schema.json` | `2376c7fcb20662558d5696b404a9d66c02b998ffb4a957b0aecf14e676f21c42` |
| `…/architecture/ADR-F051-01-home-cards-and-header-controls-as-framework-registries.md` | `8b562bd3bcbcb1c08d0889bc65a8b86ff197b38b88bdf2eee06c6e65ae74422a` |
| `…/architecture/ADR-F051-02-sentence-case-and-type-roles-as-tokens.md` | `9bfa3dd859bb4b05c30e931bcaac2d180e0984e37cc75f637c15d30f62a827cb` |
| `…/architecture/ADR-F051-03-count-read-for-the-home-charts.md` | `7c7914f13169c3a48b7f49e3004d01208444cf7cdce8baf8b1e3c9705310a9b0` |
| `…/architecture/CR-F051-01-token-contract-2-1-0.md` | `be0333c5b111aa7cf95c0b9b7c272fc9130cb3c320145900dcf2923321f18f31` |
| `…/architecture/CR-F051-02-shell-ui-header-home-sign-in-command-bar.md` | `1297f63fd1000289a3ee39066dc0216ba30e3dd0a9cff205efb3f549242cbb35` |
| `…/architecture/CR-F051-03-building-blocks-home-cards-and-families.md` | `71ab5690ea8a3e104dab34abd4054c80343fbfaacc7fcf5c34998e8f3a530062` |
| `…/architecture/CR-F051-04-register-count-by-organisation-type.md` | `644f9a25c0b37ac3f15bf39d9bb18e3c7607f630cc4c2f8d78619ddd6e474c1f` |
| `…/threat-model.md` (D04) | `712313dede78dec5ef4216c3c4a1843fdc113da99f54682baa3389e2f0571f8a` |
| `…/nfr-verification-plan.md` (D05) | `71c008fecbf137e44cd1e553f51b3870f7ed0b732c2fd2ff0653800ad2d295ab` |
| `…/test-strategy.md` (D07) | `bc3960db731f0f22f2591ac21f55a96247fba161288f9fabfdee66c0cd8b4da2` |
| `…/connector-impact.md` (D11) | `fef3b04c711b703cef8b13a07e8f18734b421725cb2cbc012c869ec67efce4b4` |
| `…/privacy-assessment.md` (D12) | `f7f3faba475d624f7460fb91b6f2eaa6729607f032736037bd3742d6fa959302` |
| `…/cost-model.md` (D13) | `4e8d958d68e72f1d88ecc9142053d6f63af3a611d675acc2fb98c25c8d644e56` |
| `…/ring-fencing-residency.md` (D14) | `32ab5050ae9f4fae4c3198981ed2e3330a6b0b244e40e62e42cec50a244241ec` |
| `…/checklists/open-items.md` | `b35ae6f9b477e4c27934f34ac0e48a9f576ef4eeb88b005da6cb6d5069adbf09` |
| `…/checklists/spec-changes.md` | `aebf19f80145b47c8b72ffe80354ed825e685047acd88d809b350a188cc66f31` |
| `…/checklists/requirements.md` | `578d498699a434ed6d3da35143d178c613958723d4317036f8dc45f61b6090bb` |
| `…/review/moved-out.md` | `7e50e984910da9d6c090a4209993a543c22aa5dde9f052b823d81af1b7568c91` |
| `…/review/impact.md` | `135a970b5f2a3313e5d743aa01af7544a103c0917e8632e2b36b1f251637df46` |
| `docs/architecture/architecture.md` (proposed change: §14, revised) | `ea2fc16e719e9767b2c020f8c2b7ce354f29ee89607be474afef5dbfd4e73686` |

Other inputs the plan cites by hash: `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` `7e559bb036a3d29e04de309436e8be725ec2ac3cda09581a7969a78958608419`; `packages/navigation-catalogue/navigation-catalogue.ts` `640dce7916d8a1f1df5f16d18a473265932dd595da8152d47017098d9dea3e71`; `apps/web/src/shared/components/Icon.tsx` `30723081d9c70a044de761140aec902fb79b23e41e7f0aaef5dee18438b0942e`; `icon-name.ts` `5902b53d5cc016687a844fe1e824846542eb00d68e40684f117a25374a6c8e5f`; `reviews/spec-review.md` `bef5461f527490fb91a6cc53d50acefd62567270c999917c4df51b40e71b0f6c`; `reviews/plan-review.md` `c6c13ca14b6f71048ca5217b6779ae255d930363e3590f0dbb97d4a03c4421f2`.

These hashes are **Observed** from `shasum -a 256` on the files as they are now (not from `check_gate.py --hash`, which was not run). The pack itself is not hashed.

## 2. Summary

- **F-051 is the theme feature.** After it merges every screen has the theme of `design/target.html`. The plan is **38 tasks in two phases** (cap 40): phase 1 (tasks 1 to 18) is the theme tokens, the shell (sidebar, header, search box, avatar menu, quiet SIMULATED DATA tag), the `Page`, `Card` and `SectionTitle` components with outline icons, sign-in, Home with its tiles, empty states, risk grid and two donut charts, then the stakeholder list and person page, and ends with the **stop for the coordinator's screenshot review**; phase 2 (tasks 19 to 38) is every other screen, the style-guide "Use the theme" section, the automated checks, dark and contrast sets, accessibility, performance and the evidence.
- **Every screen is listed** with the components it composes ("Screens" in `plan.md`, 27 rows). F-028's Ask pane and F-016's interaction screens are not on this checkout; they are listed, and `scripts/list-routes.ts` fails the build if a screen on the base is not in the list.
- **One new read** (ADR-F051-03, CR-F051-04): counts by organisation type for the two Home charts. No existing door fits (the list returns 100 cards a page and no organisation type). The counting method is an open decision for the tech lead at G4 (DEC-F051-14).
- **Home cards** are registered through the framework (ADR-F051-01) with one rule: a refused read draws nothing and no text; an unavailable read shows a general message in that row; trust facts come from the read's reply.
- **Settled by the owner**: sentence case (OI-F051-01 closed). **Moved out**: the work-record, board, matrix, feed, command bar refinement, Ask pane frame and adoption guide stories.
- **Not added**: no package, service, licence, font or font service. Cost is zero.

## 3. Constitution Check

All of P1 to P20 are mapped to their gate controls in `plan.md`.

**Open, not passed**:
- **P7**: the D14 confirmation (OI-F051-04), interim default "confirmed", due **G5**.
- **P8**: REG-004 (OI-F051-05), interim default "not engaged", due **G5**.
- DEC-F051-14 (counting method), owner tech lead, due G4.

**Closed by this round**: **P5** (contracts before implementation): both schemas parse as JSON; the ajv compile and the per-kind refusal are task 1 (TS-01). **The capitals conflict** (OI-F051-01): the product owner decided sentence case on 7 Dec 2026 and confirmed the theme target the same day; it is recorded in the plan as an owner decision.

## 4. Change requests on merged features (decide each)

| CR | Changes | Effect |
|---|---|---|
| CR-F051-01 | F-050 token contract 2.0.0 → 2.1.0 | Case tokens `none`; type roles; brand accent, canvas, hairline, kind, sidebar, header, card, badge, strip, input, toggle tokens with dark and contrast values; `radius.card` 10 px; no new overridable component token |
| CR-F051-02 | F-010 `shell-ui.md` | Sidebar, header, tag, avatar menu, group disclosure, Home replaced, sign-in card, every page frame. The palette is **unchanged**. A short list of visual-structure tests change mechanically, none with an access assertion |
| CR-F051-03 | F-013 `building-blocks-ui.md` | Additive: Home card registry; `Page`, `Card`, `SectionTitle` |
| CR-F051-04 | F-014 `register-bff.openapi.yaml` | Additive: one read-only operation, counts by organisation type; same access rule as the list |

## 5. Assumed defaults and agent decisions for the approver

| Item | What I chose and why |
|---|---|
| Family stories moved out (DEC-F051-01) | Plan feedback 1: the theme is about 35 tasks; with the families it is over 40. The receiving features have not agreed yet, so OI-F051-02 asks the roadmap owner to add the scope to their briefs |
| Outline icons as inline vector paths (A-10, OI-F051-10) | The icon set has 17 text-character icons and none for navigation. An icon package would be a new dependency |
| Radius 10 px, brand `#0F6E56`, accent `#EF9F27` | The target's values as light defaults (A-12); the second brand overrides them with no code change |
| Help line kept (OI-F051-11) | The target does not draw it; FS §9.4 S1 lists it. The coordinator may drop it |
| Count read before a dedicated aggregate (DEC-F051-14) | Proposal only; the safe default answers 503 above a cap rather than a partial count |
| Pack version: next free minor (OI-F051-06) | Order coordinated under DLG-001 |
| All spec-review and plan-review "worth fixing" items | Answered in research R-18 |

## 6. Checks run in this session

| Check | Result |
|---|---|
| `check_gate.py` (G2, `--baseline`, `--hash`) | **not run**: the command was not approved in this non-interactive session. The G2 approval is stale for the revised spec, and applying feedback does not require the check |
| Both new schemas compile with ajv (a one-off script) | **not run** (not approved). The reviewer's JSON parse of the earlier files stands; the compile and the per-kind refusal are task 1 of phase 1 (TS-01) |
| Hashes (section 1) | **Observed** (`shasum -a 256`) |
| build, test, lint, type check, scan | n/a at plan stage (no code changed) |

## 7. Risks

- The count read changes a merged feature's contract. Mitigation: one additive operation with the list door's access rule and probe (ADR-F051-03, TS-09, TS-20); rollback is a revert.
- The quiet SIMULATED DATA tag could be missed. Mitigation: it stays on every page, with a contrast pair and a presence test on every route (T-51-10).
- Screens that reach the base after this plan could stay unthemed. Mitigation: the route list script and TS-14.
- The coordinator may reject a screen at the phase-1 stop. Mitigation: the stop is built into the task order; phase 2 starts only after it.
- The mocks' access rules are an early warning only. Evidence for the count read's access rule comes from sandbox mode, which a person runs.

## 8. Recommended next step

Re-approve G2 (the spec changed), then approve or reject G3. After G3, `/speckit.tasks` writes tasks 1 to 38 from `plan.md`, with the stop after task 18.

Waiting for human decision on G3.
