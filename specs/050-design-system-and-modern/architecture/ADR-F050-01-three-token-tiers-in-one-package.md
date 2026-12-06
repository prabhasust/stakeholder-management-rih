# ADR-F050-01: Three token tiers in the one design-token package; base tokens are never CSS variables

**Status**: Proposed (G3) | **Date**: 2026-12-06 | **Deciders**: architect (G3); design lead consulted | **Feature**: F-050

## Context

FR-002 asks for base, semantic and component tokens, with screens and primitives never using a base token or a value
of their own, while F-010's 19 FS §9.2 names keep working (D-04: the token contract change needs an ADR and a G3 change
request). F-010 ADR-F010-04 put the tokens in `packages/design-tokens`, applied as one CSS custom property per token.

## Decision

1. One package stays. `base.ts` holds raw values per set; `tokens.ts` holds semantic tokens (the 19 FS §9.2 names
   unchanged plus the new names of `data-model.md` §1.2), each written as a reference to a base name and resolved in
   the package; `component-tokens.ts` holds component tokens, each a reference to a semantic token.
2. `apply-tokens.ts` sets **semantic tokens only** as CSS custom properties. Component tokens are emitted once into
   `apps/web/src/shared/theme/component-tokens.css` as `var(--<semantic>)` references. No `--base-*` variable exists.
3. The contract becomes `design-tokens.schema.json` 2.0.0 (`contracts/design-tokens.schema.json`), applied to F-010's
   file by CR-F050-01 part A. A profile may override semantic colour tokens (hex only) and the three non-colour tokens
   F-010 already allows; nothing else (T-08 unchanged).
4. A token-use check in `npm run lint` fails on any literal colour, length or duration, and on any `var()` that is not a
   semantic or component token, outside the package and `shared/theme/` (research R-11).

## Consequences

- FR-002's "no base token on a screen" is structural; SC-002 is counted by the check.
- F-027 (Power BI theme) reads the same package; the major version tells it the shape changed.
- The contrast report resolves component tokens before it computes a ratio (ADR scope of CR-F050-01 part B).

## Alternatives considered

A second package for base tokens (two places for one concept, P3); a token build tool (new dependency, P15); base tokens
as CSS variables guarded by lint only (weaker control).

## Sources

FR-002 to FR-006, D-04 (spec `4a1df4f60cc9`); F-010 ADR-F010-04; FE-26 (frontend standard 2.7.0 `b8e12203c5c5`).
