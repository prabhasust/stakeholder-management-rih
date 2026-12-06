# CR-F051-01: Token contract 2.1.0: sentence case, type roles and the theme colours

**Status**: Proposed (decided at this G3) | **Changes**: `specs/050-design-system-and-modern/contracts/design-tokens.schema.json` (F-050, merged) and the code that implements it (`packages/design-tokens/tokens.ts`, `component-tokens.ts`, `token-pairs.ts`) | **Owner of the changed artifact**: F-050 tech lead | **ADR**: ADR-F051-02

F-051 does not edit F-050's contract file during the plan. The implement stage applies this patch in one task (phase 1), and F-050's file is re-approved at the F-051 code gate (`AGENTS.md`, stale approvals).

## Patch

| Part | Before (2.0.0) | After (2.1.0) |
|---|---|---|
| `title` | "SRIH design tokens 2.0.0 …" | "SRIH design tokens 2.1.0 … (CR-F051-01)" |
| `button.primary.case` | `const: "uppercase"` | `const: "none"` (FR-032; owner decision, OI-F051-01 closed) |
| new `button.secondary.case`, `tab.label.case`, `menu.item.case` | — | semantic, `const: "none"`, `overridable: false` |
| `font.family` | pattern "Segoe UI" | unchanged pattern; value refined (R-03), ≤ 120 characters |
| new `font.weight.medium` | — | semantic, `enum: ["500"]` |
| `radius.card` | `8px` | `10px` (the target; still overridable) |
| new semantic colours | — | `color.brand.light`, `color.brand.line`, `color.brand.accent`, `color.canvas`, `color.border.hairline`, `color.kind.interaction`, `.commitment`, `.issue`, `.risk`, each with its base value in light, dark and contrast (`data-model.md` §1) |
| new component tokens | — | every `component.*` name listed in `data-model.md` §1 (sidebar, header, canvas, card, title, badge, strip, input, toggle, type roles, mark, home tile), each `{ "ref": "<semantic name>" }` |
| `required` list of names | 2.0.0 list | 2.0.0 list + the names above |

Code: `SAFE_VALUE["button.primary.case"]` changes from `/^uppercase$/` to `/^none$/`; the new case tokens get the same check. `token-pairs.ts` adds these pairs, in 3 sets × 2 densities (FR-024, FR-054): sidebar text on sidebar background; group title on sidebar background; current text on current band; current bar on current band (interface part, 3:1); header accent on header background (3:1); title text on canvas and on card; badge icon on badge; brand button text on brand button; secondary button text on card; toggle selected text on selected background; input border on card (3:1); mark text on mark background; each of the four strips on card (3:1) and kind word on card; status chip text on its tint; risk-grid count on each of the three grid fills; donut series colours on card (3:1); avatar initials on `color.brand.light`; simulated tag text on header background.

## Effect on others

- Profiles: the new colours are semantic, so a profile may override them (F-050 rule); profile schema 1.4.0 is unchanged. The second-brand test profile (`tests/fixtures/environment-profiles/second-brand.json`) is extended with `color.brand.accent` and the kind colours so TS-05 proves the switch.
- Merged tests: any test asserting `uppercase` (`tests/unit/design-tokens*.test.ts`, F-050 contrast or token tests) is changed to `none`, and any test counting the token names changes its count; each is listed in `implementation-notes.md` as a mechanical change from FR-032 and FR-046 to FR-054.
- Rollback: restore 2.0.0 from the F-051 merge base.

## Sources

Spec FR-021, FR-024, FR-032, FR-033, FR-046 to FR-054 (revised); `design-tokens.schema.json` (`b0c6991bd199`); `tokens.ts` (`a601766fd4d1`); `design/target.html` (`e8b004dd6bbc`).
