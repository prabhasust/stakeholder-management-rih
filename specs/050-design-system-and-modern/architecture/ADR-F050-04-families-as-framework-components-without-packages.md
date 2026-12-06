# ADR-F050-04: The three families are F-013 framework components in plain CSS, with no new package

**Status**: Proposed (G3) | **Date**: 2026-12-06 | **Deciders**: architect (G3); tech lead | **Feature**: F-050

## Context

FR-013 and FR-043 need one shared implementation of each primitive and each family as reusable components. FR-012 and
the user's instruction forbid a new dependency without an ADR. The families need a trend chart, an organisation chart
with zoom, a board with pointer and keyboard moves, a risk matrix and a feed. F-013 ADR-F013-03 built its blocks with no
new package.

## Decision

1. Primitives stay in `apps/web/src/shared/components/`, framework parts in `apps/web/src/shared/records/`; the three
   families are new folders `apps/web/src/shared/families/people-directory/`, `work-record/`, `social-feed/`. Later
   features import from these; none restyles them.
2. Styling is plain CSS files imported by each component (Vite's built-in CSS handling), class names prefixed `srih-`.
   Inline style objects of merged components move to classes so density, reduced motion and forced colours apply.
3. No package is added: the trend chart is inline SVG plus a hidden table; the organisation chart is a nested list
   drawn with CSS and scaled in three fixed zoom steps; the board uses native HTML drag and drop and a keyboard
   "Move to…" menu; the matrix is a table.

## Consequences

- No change to `package.json` dependencies; P15 and the FE-33 budget are kept (research R-17).
- The human developer reads plain React and CSS; no library internals.
- Merged components keep their exported names (aliases where renamed) so F-010, F-013 and F-014 tests keep passing
  (FR-042).

## Alternatives considered

Chart, drag-and-drop and org-chart libraries (each a dependency, ADR and bundle cost); CSS modules or CSS-in-JS (changes
how merged tests find elements, or adds a dependency).

## Sources

FR-012, FR-013, FR-025, FR-032, FR-033, FR-043, FR-058 (spec `4a1df4f60cc9`); F-013 ADR-F013-03; technology radar
`9f509be5d13a`.
