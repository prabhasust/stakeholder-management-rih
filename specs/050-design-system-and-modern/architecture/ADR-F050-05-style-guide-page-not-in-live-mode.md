# ADR-F050-05: The living style guide is a lazily loaded page, shown only outside live mode, from a generated sample

**Status**: Proposed (G3) | **Date**: 2026-12-06 | **Deciders**: architect (G3); product owner (Q2 default) | **Feature**: F-050

## Context

FR-045 asks for a living style guide in the web app, with no new tool, open to any signed-in user by its address, not
in the navigation, unreachable in live mode (Q2), and fed only from the pack's style-guide sample (FR-052).

## Decision

1. Address `/design-system`, handled by the shell's route decision like F-013's proving pages: shown only when the web
   settings' environment mode is exactly `simulated` or `sandbox`; `live`, missing or unrecognised → the shell's
   "can't find that page" page (fail closed).
2. The page and `style-guide-sample.json` are one lazily loaded chunk (`React.lazy` and a dynamic import), requested
   only after the route decision allows it. The first-load bundle does not grow (FE-33).
3. The page's controls (set, density, build state for F-021, F-024, F-030, F-035) change only what this page renders,
   in memory; no other screen reads them (DEC-F050-04).
4. The answer key is never imported by the web app; a build test checks the built assets for answer-key values.

## Consequences

- A live deployment carries the chunk file but never requests it; it holds synthetic data only. A test proves the live
  route shows not-found and makes no request for the chunk (TS-15).
- No Storybook or other tool (FR-045 "no new tool or dependency").

## Alternatives considered

Storybook (new tool and dependencies); a backend door serving the sample (a new door); bundling the sample in the first
load (budget and a live-mode exposure of synthetic text).

## Sources

FR-045, FR-052, Q2 (spec `4a1df4f60cc9`); F-010 FR-010, FR-013; F-013 proving routes (`proving-routes.ts`).
