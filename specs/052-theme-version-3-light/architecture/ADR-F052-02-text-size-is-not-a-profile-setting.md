# ADR-F052-02: A client profile no longer sets a text size

**Status**: Proposed (G3) | **Date**: 2026-12-08 | **Deciders**: architect (G3); product owner (decision of 8 Dec 2026, through the coordinator under DLG-001) | **Feature**: F-052

## Context

F-010 let an environment profile set `font.size.body` to 14, 15 or 16 px (FS §9.2 "14–16 px"). The product owner's brief of
8 Dec 2026 sets body text to 12 px for every client, and spec feedback 1 decided that profiles no longer set text sizes
(FR-027). Both published contracts change: the design-token document (`font.size.body` constraint and its catalogue row) and
the environment profile (`tokenOverrides`). `AGENTS.md` requires an ADR and a G3 change request for a public contract change.
The baseline departure (FS §9.2) is OI-F052-01; its change note is the baseline owner's.

## Decision

1. `font.size.body` is `12px` in every set; the token document constrains it to `const: "12px"` and the catalogue marks it
   `overridable: false`.
2. The profile schema's `tokenOverrides` no longer lists `font.size.body`. Because `tokenOverrides` refuses unknown
   properties, a profile that sets it fails validation at load, exactly as any non-overridable setting does today (Story 5 sc.
   4). `SAFE_VALUE` in `tokens.ts` drops the entry, so the apply step also ignores it (defence in depth, T-08).
3. No other text size becomes overridable. Colour settings stay overridable (FR-015), including the five new roles of
   ADR-F052-01.
4. Profile `schemaVersion` values are unchanged; the schema description records the change (precedent: F-051 under 1.4.0).
   No profile in the repository sets `font.size.body` (research R-08).

## Consequences

- Every client sees the owner's sizes. A client that needs larger text uses the browser's zoom or text size, which FR-019
  proves to 200%.
- The F-010 and F-050 unit tests that set 14 to 16 px through a profile are changed to expect refusal (FR-017).
- Rollback: revert the F-052 merge; the property returns.

## Alternatives considered

- Keep the property with `const: "12px"`: a setting that cannot change; the spec says "refused".
- Allow 12 to 16 px: against the owner's decision.

## Sources

Spec FR-027, OI-F052-01, Story 5 sc. 4 (`fef2170da7a6`); `environment-profile.schema.json` (`900d8af6fdef`);
`design-tokens.schema.json` (`f9c1c30dfa2a`); FS §9.2 (`40af607252ed`); `AGENTS.md` (`3d9095501b41`).
