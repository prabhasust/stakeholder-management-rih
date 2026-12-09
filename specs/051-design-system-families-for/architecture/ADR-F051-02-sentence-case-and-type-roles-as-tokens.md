# ADR-F051-02: Sentence case, the type roles and the theme colours are token values, not component code

**Status**: Proposed (G3) | **Date**: 2026-12-07 (revised after plan feedback 1) | **Deciders**: architect (G3); design lead | **Feature**: F-051

## Context

The product owner decided on 7 Dec 2026 that buttons, tab labels and menu items are in sentence case (owner P-01, FR-032), that the theme sets a refined system font stack and a type scale (owner P-02, FR-033), and that every screen has the theme of the design target (FR-046 to FR-058). F-050's token contract fixes `button.primary.case` to `const: "uppercase"`, and `tokens.ts` accepts only `^uppercase$`. FS §9.2, §9.5 and S1 describe capitals. **The conflict is settled** (plan feedback 1, section 7): the capitals describe how the baseline mock-ups were drawn; the product owner, who owns the baseline content, chose sentence case, and confirmed the theme target the same day. It is recorded in the plan as an owner decision and OI-F051-01 is closed. This ADR keeps the choice one token to reverse. ADR-F050-01 sets three tiers: base, semantic and component, with component tokens referring to semantic ones.

## Decision

1. Change the semantic `button.primary.case` to `none`, and add `button.secondary.case`, `tab.label.case` and `menu.item.case` (semantic, `none`) with their component tokens. Every button, tab and menu item reads its case from these, never from a literal.
2. Add the type roles as **component** tokens that refer to existing semantic sizes and weights (`component.type.page-title.*`, `.heading.*`, `.body.*`, `.label.*`, `.number.*`). Add one semantic weight, `font.weight.medium` (`500`). Refine `font.family` to a system stack that keeps "Segoe UI".
3. Add the theme colours as **semantic** tokens (`color.brand.accent`, `.light`, `.line`, `color.canvas`, `color.border.hairline`, `color.kind.*`) with component tokens for the sidebar, header, card, title, badge, strip, input, toggle and mark. They are semantic colours, so a profile's second brand may override them (F-050 rule); no component token is overridable. `radius.card` becomes `10px` (the target).
4. Token contract 2.0.0 becomes **2.1.0** (CR-F051-01). The contrast report covers every new pair. The token-use check refuses literals, in fail mode.

## Consequences

- Reversing sentence case is a change to one semantic value per token, with no component change.
- DOM text does not change, so behaviour tests keep their assertions. Only computed `text-transform` changes (TS-02).
- No font file or font service is loaded. The network list in TS-02 and TS-18 shows 0 font requests.
- The second brand re-colours the whole theme from the profile (TS-05).

## Alternatives considered

CSS written in each component (many places to change; against FE-26); new semantic role tokens for type (they duplicate existing sizes, against P3); a web font (forbidden by F-050 FR-012); a second stylesheet per brand (a file per client, not a token).

## Sources

FR-032, FR-033, FR-046 to FR-054 (spec, revised); plan feedback 1 sections 2 and 7; F-050 `design-tokens.schema.json` 2.0.0 (`b0c6991bd199`); ADR-F050-01 (`0d3518be7f87`); `tokens.ts` (`a601766fd4d1`); FS §9.2 (`40af607252ed`); `design/target.html` (`e8b004dd6bbc`).
