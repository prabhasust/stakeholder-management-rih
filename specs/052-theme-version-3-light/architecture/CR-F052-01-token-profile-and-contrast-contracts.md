# CR-F052-01: Token contract 2.2.0, profile token overrides, contrast report 1.2.0

**Status**: Proposed (decided at this G3) | **ADRs**: ADR-F052-01, ADR-F052-02 | **Owner of the changed artifacts**: F-010 tech lead (the files live in `specs/010-web-app-shell/contracts/`; F-050 and F-051 changed them by CR-F050-01 and CR-F051-01)

F-052 does not edit these contract files during the plan. The first implementation tasks apply this patch with a failing
contract test first (TS-01), and the files are re-approved at the F-052 code gate (`AGENTS.md`, stale approvals).

## A. `design-tokens.schema.json` 2.1.0 → 2.2.0

| Part | Before (2.1.0) | After (2.2.0) |
|---|---|---|
| `title` | "SRIH design tokens 2.1.0 … (CR-F051-01)" | "SRIH design tokens 2.2.0 … theme version 3 (CR-F052-01)" |
| `font.size.body` | `enum: ["14px", "15px", "16px"]`, "FS §9.2: 14–16 px" | `const: "12px"`, "Owner, 8 Dec 2026 (FR-001, FR-027; OI-F052-01 departs from FS §9.2)" |
| `catalogue.*.overridable` description | "… the three non-colour tokens F-010 already lets a profile set (font.family, font.size.body, radius.card)" | "… the two non-colour tokens a profile may set (font.family, radius.card). Text sizes are not overridable (FR-027)" |
| new required semantic colours | — | `color.text.heading`, `color.sidebar.current.bar`, `color.progress.track`, `color.band.ink`, `color.band.ink.risk`, each `$ref: colour` |
| new required semantic length | — | `font.size.input.touch` (`$ref: length`) |
| new component tokens | — | `component.type.meta.size`, `component.type.meta.weight`, `component.type.input.touch`, `component.progress.track`, `component.band.ink`, `component.band.ink.risk` |
| `font.family.display` description | (serif display stack) | "Same value as font.family since theme version 3; no serif face (FR-002)" |
| limits | catalogue ≤ 260, components ≤ 150 | unchanged (about 232 and 120 after F-052) |

**New roles and their values in every set** (spec review "Worth fixing" 1):

| Token | Light | Dark | Contrast |
|---|---|---|---|
| `color.text.heading` | `#465469` | `#E4E9F2` | `#FFFFFF` |
| `color.sidebar.current.bar` | `#B7785D` | `#E3A081` | `#000000` |
| `color.progress.track` | `#E8EEF2` | `#232B3C` | `#0A0A0A` |
| `color.band.ink` | `#000000` | `#101A33` | `#000000` |
| `color.band.ink.risk` | `#FFFFFF` | `#101A33` | `#000000` |
| `font.size.input.touch` | `16px` | `16px` | `16px` |

Every changed value of an existing token is in `data-model.md` §1.

Code: `base.ts` (new base tokens `base.text.heading`, `base.side.current-bar`, `base.progress.track`, `base.band.ink`,
`base.band.ink-risk`; values of §1), `semantic-names.ts` (six names), `tokens.ts` (`BASE_OF`, `SHARED`, `tokenSetVersion`
"2.2.0", `SAFE_VALUE` loses `font.size.body`, `catalogueRow` overridable list loses it, new `resolveColour`),
`component-tokens.ts` (re-points and additions, `data-model.md` §2).

## B. `environment-profile.schema.json`, `$defs.tokenOverrides`

| Part | Before | After |
|---|---|---|
| `font.size.body` | `{"type":"string","pattern":"^1[4-6]px$"}` | **removed**: a profile that sets it fails validation (`additionalProperties: false`) |
| new colour overrides | — | `color.text.heading`, `color.sidebar.current.bar`, `color.progress.track`, `color.band.ink`, `color.band.ink.risk`, each `$ref: hexColour` |
| description | "… the 19 FS 9.2 names and, from 1.4.0, …" | adds: "F-052 (CR-F052-01): text sizes are not overridable; font.size.body is refused. The selected-item bar takes the profile's accent when the profile sets the accent and not the bar (ADR-F052-01)." |
| `schemaVersion` values | `1.0.0` … `1.4.0` | unchanged (ADR-F052-02 decision 4) |

## C. `contrast-report.schema.json` 1.1.0 → 1.2.0

| Part | Before | After |
|---|---|---|
| `title` | "… 1.1.0 …" | "… 1.2.0 … (F-052 CR-F052-01 C: 7:1 in the contrast set; pairs not checked)" |
| `generatedFrom.schemaVersion` | `const: "1.1.0"` | `const: "1.2.0"` |
| `rows[].required` | `enum: [4.5, 3]` | `enum: [7, 4.5, 3]`; 7 for every `text` row of the `contrast` set (FR-010, FR-018) |
| new `notChecked` (required) | — | array (≤ 40) of `{ foreground, background, set?, reason: "decorative" \| "not-drawn" \| "disabled-exempt", note }`, `additionalProperties: false` (FR-018, Edge cases). `set` (`light`, `dark` or `contrast`) is present only when the pair is left out of one set and checked in the others |

Code: `token-pairs.ts` (the pair list of `data-model.md` §4; `REQUIRED_RATIO` with the contrast-set text threshold; a pair may name the sets it is drawn in;
`PAIRS_LEFT_OUT` becomes the `notChecked` source), `contrast.ts` (`resolveColour`, `schemaVersion` "1.2.0", `notChecked`).

## D. Test changes this CR causes (FR-017; each listed in `implementation-notes.md` as a mechanical change)

| Test (base commit) | Change |
|---|---|
| `tests/unit/environment-profile-tokens.test.ts`, `tests/unit/design-tokens/tokens.test.ts`, `packages/design-tokens/tokens.test.ts` | a profile setting `font.size.body` to 14–16 px is now **refused**; body is 12 px |
| `packages/design-tokens/theme-tokens.test.ts`, `contrast.test.ts` | version 2 values, the amber button pair, the serif stack, the 40 px title → version 3 values; removed and new pairs (`data-model.md` §4); 7:1 in contrast |
| `tests/unit/design-tokens/apply-tokens.test.ts` | the bar's derived default; `font.size.body` ignored |
| `tests/e2e/design-theme.spec.ts`, `design-shell-theme.spec.ts`, `design-register-theme.spec.ts`, `design-style-guide-theme.spec.ts`, `design-framework-record.spec.ts`, `design-theme-checks.spec.ts` | version 2 look assertions (serif titles, amber button, brand-coloured sidebar and titles, weight 600 card titles) → version 3 |
| `tests/e2e/shell-colour-signals.spec.ts` (F-010 non-colour signal) | current item weight 700 → 500; `aria-current` and the bar still asserted |
| `tests/fixtures/environment-profiles/second-brand.json` | completed for version 3 (sidebar, sidebar text and hover, brand primary and light, focus ring, bar: data model §4), so its contrast report passes (FR-015) |
| `tests/e2e/design-shell-theme.spec.ts` | also: where it asserts the sidebar focus ring in the sidebar text colour or the pill in brand primary, version 3 values |
| `tests/e2e/design-brand-switch.spec.ts` | the "no package placeholder" list leaves out values a non-overridden role also holds; sidebar text, current text and tile icon are asserted positively (TS-12) |
| `tests/unit/design-screen-list.test.ts`, `tests/e2e/design-screens.ts`, `design-screen-states.ts` | FR-013 states added; nothing removed |
| `tests/e2e/design-accessibility.spec.ts` (added at tasks feedback 1) | a sidebar control's focus ring is expected in `color.focus.ring`, no longer in the sidebar text colour (FR-005) |
| `tests/e2e/design-polish.spec.ts` (added at tasks feedback 1) | current navigation item weight 700 → 500; the bar is still asserted |

None of these changes what a test asserts about behaviour, data, access rules or words.

## Effect on others

- F-027 (Power BI theme, later) reads the same package; the minor version and the new roles tell it what changed.
- Rollback: restore 2.1.0, the profile schema and contrast report 1.1.0 from the F-052 merge base.

## Sources

Spec FR-007, FR-010, FR-015, FR-017, FR-018, FR-026, FR-027 (`fef2170da7a6`); `design-tokens.schema.json` (`f9c1c30dfa2a`);
`environment-profile.schema.json` (`900d8af6fdef`); `contrast-report.schema.json` (see G3 pack); `reviews/spec-review.md`.
