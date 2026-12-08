Ready for review

# G3 pack: F-052 Theme version 3, light slate theme on every screen (prepared by agent for human review)

**Approver**: architect (held by the product owner under WVR-001), or the coordinator as product owner delegate under DLG-001
for the look decisions. **The G3 approval record should carry**:
- acceptance or rejection of ADR-F052-01, ADR-F052-02, CR-F052-01 and CR-F052-02. The CRs change merged contracts: F-010's token, profile and contrast-report schemas, and the UI contract texts of F-010, F-050 and F-051;
- acceptance of the **version 3 design target** (`specs/052-theme-version-3-light/design/target.html`) as the acceptance picture (FR-016);
- the plan decisions DEC-F052-01 to DEC-F052-10;
- OI-F052-04 (error text on `surface.alt`): the one point of plan feedback 1 applied differently. OI-F052-02 (Q6) is closed: plan feedback 1 accepted the default.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/052-theme-version-3-light/spec.md` (unchanged since G2) | `fef2170da7a6e5dd0fca1041914c6f1e9f744a86da8ee56105bab6b52e78370e` |
| `…/plan.md` | `da6822c0957f41c96b55b724a4b8f68ba39a59fbfcd2556923c06f622031f21e` |
| `…/design/target.html` (**version 3 target**, FR-016) | `31c0059fa9c390a23f0485f6a94a270f38e3823b44f23e3f65193476b14a17f3` |
| `…/research.md` | `fbe2e6114c152307abf4f084d99425b8979ca10cab05ad14cb2c60e5cfc67921` |
| `…/data-model.md` | `8d5b8e04ea139a289f683616c1e08bc0400dbd65eb3652106b1828a4c656e6e1` |
| `…/quickstart.md` | `58e570d861c197f0481b3828fd7edff4ff3a3bc1f2f2856a1378c3f6c36313fe` |
| `…/contracts/theme-v3-ui.md` | `3b84adfbc26e2de77b4248f9c1a19fc174db0fed0f392408a8be8d96d08a4597` |
| `…/architecture/ADR-F052-01-version-3-theme-as-token-values.md` | `c3d34e271d155a0d3cd09d67ac76969b22f13b0ca37980b9f8cc8046b9e1bafd` |
| `…/architecture/ADR-F052-02-text-size-is-not-a-profile-setting.md` | `57d5ecf48a713f95792b3dfe16e4e19ba0856daf8b728c66a932c9e86934a8d2` |
| `…/architecture/CR-F052-01-token-profile-and-contrast-contracts.md` | `6cc5a54853cc09f4019adbf03d984b6b5a043809659ac3a4261152571231c481` |
| `…/architecture/CR-F052-02-ui-contracts-current-item-and-theme-text.md` | `b495e5e43245e4983a84a7a98418d4b8b4e98987965ffd4e22906b262cf50f88` |
| `…/threat-model.md` (D04) | `d8da8455176faf8edc6aa7f0d64104043a7212277986b0cd789fe385ed66ebe7` |
| `…/nfr-verification-plan.md` (D05) | `2b08dfaa22c08ad5694f0a6d8ea22ba9246671e6debea633d46467722e4e82bf` |
| `…/test-strategy.md` (D07) | `8aa9481ab87fb17bf564f96c389d227b12b8611028a9e80bd9884eba8eb2e2a3` |
| `…/connector-impact.md` (D11) | `9b8fd8337f7ce2746997de576df1fab0162d0c7bf206ebf97cb6c576c92ba518` |
| `…/cost-model.md` (D13) | `761652381cdb0826c3d25f0a2e79fd5e7e0fa9b463778459c352224b2bbe1493` |
| `…/checklists/open-items.md` | `fbcb5b4e343d996fed6972cd474a7a03cf4077985c494368a56bbb540d4f808a` |
| `…/checklists/spec-changes.md` | `d5e615b2278edddc2d386f1bd902cff0ab7069eba5ad9511fb189912b2a182d5` |
| `…/checklists/requirements.md` (spec stage, unchanged) | `6d4150995a194f5552ffd5d67281527f200dfc87a7637dc483ea6b08704b6a84` |
| `docs/architecture/architecture.md` (proposed change: new §16) | `a289b9b29be95e79ce3641da906754ec231da53c83c0efc80bcce79b70bebac6` |

Inputs cited by hash: `governance/approvals/052-theme-version-3-light/G2.yaml` `75caa9c9c598…`; `reviews/spec-review.md`
`369e3be37a73…`; `review/impact.md` `fef67979ab6c…`; `reviews/plan-review.md` `bf7d1648fd72…`;
`review/plan-feedback-1.md` `e33a54aea684…`; `prompts/apply-feedback.md` `9f8c6b47dc2b…`; constitution 1.5.0 `78ee5719561f…`; gate catalogue 2.7.0
`06b04dc70974…`; `design/design-system.md` `55dee2c4789c…`; `packages/design-tokens/tokens.ts` `8d58e3603e19…`, `base.ts`
`7831b6abf10e…`, `token-pairs.ts` `aec616d78409…`, `component-tokens.ts` `439ee4297963…`, `semantic-names.ts` `af5974c747d8…`,
`contrast.ts` `9c40c65852e0…`; `apps/web/src/shared/theme/apply-tokens.ts` `90ae62639e06…`, `base.css` `e196b7fbe604…`;
`specs/010-web-app-shell/contracts/contrast-report.schema.json` `09b0e5741c79…`, `shell-ui.md` `17db7e11b6c1…`;
`specs/051-design-system-families-for/contracts/families-ui.md` `3ec2773e63e4…`, `plan.md` `e9fecf067cea…`, `design/target.html`
(version 2, replaced) `cc6ae39ba3ba…`; `package.json` `3fd936bd89cd…`; `prompts/plan-context.md` `11be95e967fb…`;
`prompts/author-self-check.md` `1bc0523273b1…`.

Hashes are **Observed** (`shasum -a 256`, taken after plan feedback 1). The pack itself is not hashed.

### The version 3 target (FR-016, Story 4 sc. 5)

Open `specs/052-theme-version-3-light/design/target.html` in a browser. It is this product's own picture, with eight panels:
1. Home at 1440.
2. Home at 390, with the bottom bar's Home item current.
3. Stakeholder list with the detail panel at 1440.
4. Stakeholder list at 390, with **16 px inputs** (FR-026) and no bottom-bar item current.
- 4b. The same list with its **detail panel** at 390: a dialog that covers the list.
5. Person page at 1440.
6. Person page at 390.
7. The values in use, with the owner's values starred.

Every panel is on the **`#F2F6FC` canvas, not white**. This is the canvas departure, OI-F052-01. The layout and words are
today's screens. People and organisations come only from the synthetic cast (Madhav Ishikawa, Adele Garrick, Adele Lyndon,
Adele Mercer, Agus Boonmee and cast organisations). It shows no name, logo or wording from the owner's reference. A PNG render
was **not run**: the headless render command needs approval in this session.

## 2. Summary in five lines

- Every screen gets the owner's version 3 type and colour **inside the same layout**: five slate text roles, no serif, a pale sidebar with a warm current bar, navy primary buttons and a `#F2F6FC` canvas.
- The change is token values plus small re-points, made through the shared CSS. Five new colour roles: heading, current bar, progress track and two band inks. One resolver gives the bar the profile's accent by default. Contrast-set colours do not change (ADR-F052-01).
- Profiles can no longer set text size (ADR-F052-02). Three published schemas change by CR-F052-01; three UI contract texts change by CR-F052-02.
- The proof: a contrast report with a 7:1 contrast-set floor; a standing version 2 value check; V3 look checks on every route; a one-off 0 px layout comparison against `0f299759`; 6 screenshots per screen beside the target.
- 33 tasks in two phases (the screen list and the "before" measurement come first), with the coordinator's review of the shell, Home, the list with its panel and the person page in between (FR-024). No new dependency, door, service or speed test. Cost is zero.

## 3. Trace coverage

- **Covered**: FR-001 to FR-027, NFR-001, NFR-002 and SC-001 to SC-011. Each maps to a plan section and a test set ("Requirement-to-design map" in `plan.md`; TS-01 to TS-19 in `test-strategy.md`).
- **Missing**: none.
- **Deferred by the spec's coverage table, not by the plan**: NFR-PERF-02 and NFR-PERF-11 (WVR-PERF-01), the NFR-UX-02 device matrix (F-036), and FE-31 and FE-32.
- The traceability script was **not run**: no tasks exist yet.

## 4. Review results

- Independent plan review pass 1 (`reviews/plan-review.md`): E02 not ready with 5 blocking findings, E03 ready. Plan feedback 1 asked for all five and every "Worth fixing" point; they are applied (section 6). **No second pass has run.**
- The spec review (pass 2) had 0 blocking findings. The plan settles the three "Worth fixing" points the G2 record carried (`checklists/spec-changes.md`):
  - new roles with their contrast values: R-02 and CR-F052-01 A;
  - version 2 check (a) covers only values that differ: R-14;
  - the role for labels and headers: R-15 and DEC-F052-01.
- It also settles the two plan items in `review/impact.md`: R-03 (per-set mapping of the bar) and R-13 (`design-system.md`).

## 5. Assumptions and open questions

| Item | Owner | By |
|---|---|---|
| OI-F052-01: FS §9.2 departures. 12 px and `#596779` are the owner's values; the `#F2F6FC` canvas is the coordinator's decision. The baseline change note is not a blocker | product owner (baseline owner) | G7 |
| OI-F052-04: error text on `surface.alt` (about 4.41:1) is listed as not drawn instead of checked | coordinator | G3 |
| OI-F052-03: screens merged before G5 are added at the rebase | coordinator | G5 |
| DEC-F052-01 to -10: plan decisions (`plan.md`) | architect | G3 |
| Ratios beyond the spec's early check | tech lead | G5 |

The extra ratios were hand-checked with the WCAG formula and are **Inferred**. The script run needed approval and did not
run. The build's contrast report is the proof (FR-018).

## 6. Changes since last approval

This is the first G3. `spec.md` is unchanged since G2: its hash matches the G2 record.

Changes from plan feedback 1:
- **B1**: the screen list is completed (tasks 1 and 2) before `before.json` (task 3).
- **B2**: sizes that follow the text size are pinned and every `h2` to `h4` has a role (tasks 4 and 5; R-16).
- **B3**: every place of secondary text on a tint is listed and re-coloured, with a selected-card test, before the pairs are removed (tasks 6, 7, 13; R-17). The two header rows take the heading colour (FR-003), not body.
- **B4**: the sidebar focus-ring override is removed and tested (tasks 14 and 15). The second brand keeps a dark sidebar, **in a deeper shade**: on today's, no brand primary can pass both the mark and the selected-pill pairs (data model §4).
- **B5**: target panel name at 12 px; panel 4b added.
- **Worth fixing**: all eight applied; error text on `surface.alt` is OI-F052-04.
- **Found by the author self-check**: two planned pairs would have failed the contrast set at 1:1 (focus ring on the current fill; bar on the sidebar), now `notChecked` as not drawn, so contract C's `notChecked` gains an optional `set`; the sidebar's secondary text was paired twice; F-051's brand-switch assertion would have failed because version 3 roles share values (TS-12).
- The picture and FR-003 differ in three small details of the desktop frame; the frame is kept and the build follows FR-003 (`theme-v3-ui.md` §7).

## 7. Agent self-check

- **Gate check**: `check_gate.py --feature 052 --gate G2` passed (**Observed**). This was the before-plan hook.
- **Files written**: no human-owned file was edited. The only files written outside the feature folder are `docs/architecture/architecture.md` (new §16) and this pack.
- **Merged contracts**: other features' contracts are changed only by CR, applied at implement. `design/design-system.md` is updated by a task, not in this stage.
- **Steps not run**:
  - `setup-plan.sh` did not run, because it needs approval; the plan was written directly.
  - The agent-context update was skipped, because `AGENTS.md` and `CLAUDE.md` are human-owned.
- **Commands needing approval that did not run**: the ratio script, the target PNG render and ajv compiles. Schema compile is TS-01, the first contract task.
- **Five checks**: build, test, lint, type check and scan are n/a at plan stage, because no code changed.
- **Author self-check**: the plan list in `prompts/author-self-check.md` was applied.
- **Stop events**: none.
- **Injection suspects**: none.

## 8. Recommendation (the agent's, not a decision)

Run the second review pass and `/speckit.checklist`. Then open the version 3 target and approve G3 with ADR-F052-01 and -02 and
CR-F052-01 and -02. In the same record, accept or change OI-F052-04. After G3, `/speckit.tasks` writes tasks 1 to 33. Tasks 1
to 3 (screen list, then the layout `before` capture) must run before any style change.

Waiting for human decision on G3.
