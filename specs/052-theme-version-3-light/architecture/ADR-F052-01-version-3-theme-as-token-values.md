# ADR-F052-01: Theme version 3 is token values, five new colour roles, a derived bar default and pixel line boxes

**Status**: Proposed (G3) | **Date**: 2026-12-08 | **Deciders**: architect (G3); design lead | **Feature**: F-052

## Context

The product owner decided on 8 Dec 2026 that every screen follows theme version 3 (`design/design-system.md` §0; spec FR-001
to FR-015): five text roles in muted slate, a pale sidebar, navy primary buttons, no serif, and **no layout change**. F-050
(ADR-F050-01) set three token tiers in one package; F-051 (ADR-F051-02) made type roles and theme colours token values. The
spec needs a heading colour that is not the brand colour (FR-015), a progress track and band ink with their own values
(FR-007), a selected-item bar that is warm in light and dark but keeps today's colour in the contrast set (FR-010), and every
line box held at its base height while the text shrinks (FR-004).

## Decision

1. **Values, not components.** Version 3 is applied by changing base and semantic token values (`data-model.md` §1), a small
   set of component token re-points (§2), and the shared CSS. Contrast-set values of existing tokens do not change (FR-010).
2. **Five new semantic colour roles**, each overridable by a profile like every semantic colour: `color.text.heading`,
   `color.sidebar.current.bar`, `color.progress.track`, `color.band.ink`, `color.band.ink.risk`, with the light, dark and
   contrast values of `data-model.md` §1. One new non-colour token: `font.size.input.touch` (16 px, FR-026).
3. **Derived default for the bar.** The bar reads `color.sidebar.current.bar`. When a profile sets `color.brand.accent` in a
   set and not the bar, the bar takes the profile's accent. One package function, `resolveColour`, holds the rule; the apply
   step and the contrast report both use it.
4. **Primary button on brand primary.** `component.button.primary.*` point at `color.brand.primary`, `color.brand.dark` and
   `color.brand.onPrimary`. The accent drives only the bar (by default) and the notification dot.
5. **Heading role.** Titles, record names, row titles, numbers, table headers, labels, tab and secondary button labels read
   `color.text.heading` (DEC-F052-01).
6. **No serif token value.** `font.family.display` takes the interface stack.
7. **Line boxes as pixel measures.** `layout.css` gains `--line-box-*` and `--size-current-bar` (structure, not overridable).
   Each `font-size` declaration is paired with its line box. Sizes that followed the text size (the browser's `em` margins and
   the `11ch` column) are pinned the same way (`--margin-*`, `--size-status-count`; research R-16). Values come from measuring
   the base commit.
8. **Token contract 2.1.0 → 2.2.0** (CR-F052-01).

## Consequences

- A profile changes the heading slate, the bar, the track or the band ink with no code change (FR-015, NFR-UX-07).
- The contrast set keeps every colour it has; only three new tokens get a contrast value, each equal to what that part draws
  today (FR-010).
- What the report proves is what is drawn: the same resolver feeds both.
- `font.weight.strong`, `line.height.body`, `line.height.title`, `color.brand.onAccent`, `color.brand.accentHover` and
  `color.brand.line` stay in the contract and are drawn nowhere. Removing them would break the required list for no user gain.
- Rollback is a revert of the F-052 merge (token contract 2.1.0 returns).

## Alternatives considered

- **Point the bar at the accent in every set**: the contrast bar would become `#FFC857` on `#FFFF66` (about 1.1:1), failing
  FR-018 and FR-010.
- **A per-set component mapping or a contrast-only CSS rule**: breaks ADR-F050-01 (one reference in every set) or puts colour
  outside the tokens (FR-014).
- **Re-use `color.table.header` and `color.brand.onPrimary` for track and ink**: FR-007 gives them different values.
- **Unitless line heights recomputed per role**: a child inherits the factor, so every element still needs its own value,
  with rounding drift (research R-05).
- **A second stylesheet for version 3**: two definitions of the look (P3).

## Sources

Spec FR-001 to FR-015, FR-026 (`fef2170da7a6`); `reviews/spec-review.md` "Worth fixing"; `review/impact.md`; ADR-F050-01
(`0d3518be7f87`); ADR-F051-02; `base.ts` (`7831b6abf10e`), `tokens.ts` (`8d58e3603e19`), `token-pairs.ts` (`aec616d78409`);
`design/design-system.md` (`55dee2c4789c`).
