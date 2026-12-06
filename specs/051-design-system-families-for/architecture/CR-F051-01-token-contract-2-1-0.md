# CR-F051-01: Token contract 2.1.0: sentence case, type roles, mark, Home and feed tokens

**Status**: Proposed (decided at this G3) | **Changes**: `specs/050-design-system-and-modern/contracts/design-tokens.schema.json` (F-050, merged) and the code that implements it (`packages/design-tokens/tokens.ts`, `component-tokens.ts`, `token-pairs.ts`) | **Owner of the changed artifact**: F-050 tech lead | **ADR**: ADR-F051-02

F-051 does not edit F-050's contract file during the plan. The implement stage applies this patch in one task (phase 1), and F-050's file is re-approved at the F-051 code gate (`AGENTS.md`, stale approvals).

## Patch

| Part | Before (2.0.0) | After (2.1.0) |
|---|---|---|
| `title` | "SRIH design tokens 2.0.0 …" | "SRIH design tokens 2.1.0 … (CR-F051-01)" |
| `button.primary.case` | `const: "uppercase"` | `const: "none"` (FR-032; OI-F051-01) |
| new `button.secondary.case`, `tab.label.case` | — | semantic, `const: "none"`, `overridable: false` |
| `font.family` | pattern "Segoe UI" | unchanged pattern; value refined (R-03), ≤ 120 characters |
| new `font.weight.medium` | — | semantic, `enum: ["500"]` |
| new component tokens | — | `component.button.secondary.case`, `component.tab.label.case`, `component.type.heading.size|weight|line`, `component.type.body.size|weight|line`, `component.type.label.size|weight`, `component.type.number.size|variant`, `component.mark.background|text`, `component.home.tile.background|border`, `component.home.help.background`, `component.feed.system.background`. Each `{ "ref": "<semantic name>" }` as in data-model §1 |
| `required` list of names | 2.0.0 list | 2.0.0 list + the names above |

Code: `SAFE_VALUE["button.primary.case"]` changes from `/^uppercase$/` to `/^none$/`. The new semantic case tokens get the same check. `token-pairs.ts` adds the pairs `component.mark.text` on `component.mark.background`, and the Home tile, help strip and feed system-entry text on their backgrounds, in 3 sets × 2 densities (FR-024).

## Effect on others

- Profiles: none (no new overridable token). Profile schema 1.4.0 unchanged.
- Merged tests: any test asserting `uppercase` (`tests/unit/design-tokens*.test.ts`, F-050 contrast or token tests) is changed to `none`, listed in `implementation-notes.md` as a mechanical change from FR-032.
- Rollback: restore 2.0.0 from the F-051 merge base.

## Sources

Spec FR-021, FR-024, FR-032, FR-033, FR-034 (`e8e1218eda3d`); `design-tokens.schema.json` (`b0c6991bd199`); `tokens.ts` (`a601766fd4d1`).
