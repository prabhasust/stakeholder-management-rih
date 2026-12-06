# ADR-F051-02: Sentence case and the type roles are token values, not component code

**Status**: Proposed (G3) | **Date**: 2026-12-07 | **Deciders**: architect (G3); design lead; product owner (OI-F051-01) | **Feature**: F-051

## Context

The product owner decided on 7 Dec 2026 that buttons, tab labels and menu items are in sentence case (owner P-01, FR-032), and that the theme sets a refined system font stack and a type scale with a named token for headings, body, labels and numbers (owner P-02, FR-033). F-050's token contract fixes `button.primary.case` to `const: "uppercase"`, and `tokens.ts` accepts only `^uppercase$`. FS §9.2 says "Capitals, as on the site" (conflict raised as OI-F051-01). ADR-F050-01 sets three tiers: base, semantic and component, with component tokens referring to semantic ones.

## Decision

1. Change the semantic `button.primary.case` to `none`, and add `button.secondary.case` and `tab.label.case` (semantic, `none`). Add the component tokens `component.button.secondary.case` and `component.tab.label.case`. Every button, tab and menu item reads its case from these, never from a literal.
2. Add the type roles as **component** tokens that refer to existing semantic sizes and weights: `component.type.heading.*`, `component.type.body.*`, `component.type.label.*` and `component.type.number.*`. Add one semantic weight, `font.weight.medium` (`500`). Refine `font.family` to a system stack that keeps "Segoe UI".
3. Token contract 2.0.0 becomes **2.1.0** (CR-F051-01). The contrast report covers every new pair. The token-use check refuses literals.

## Consequences

- Reversing sentence case (if OI-F051-01 is decided the other way) is a change to one semantic value per token, with no component change.
- DOM text does not change, so behaviour tests keep their assertions. Only computed `text-transform` changes (TS-02 checks it).
- No font file or font service is loaded. The network list in TS-02 and TS-18 shows 0 font requests.

## Alternatives considered

CSS `text-transform: none` written in each component (one change in many places; against FE-26); new semantic role tokens (they duplicate existing sizes, against P3); a web font (forbidden by F-050 FR-012).

## Sources

FR-032, FR-033 (spec `e8e1218eda3d`); F-050 `design-tokens.schema.json` 2.0.0 (`b0c6991bd199`); ADR-F050-01 (`0d3518be7f87`); `tokens.ts` (`a601766fd4d1`); FS §9.2 (`40af607252ed`).
