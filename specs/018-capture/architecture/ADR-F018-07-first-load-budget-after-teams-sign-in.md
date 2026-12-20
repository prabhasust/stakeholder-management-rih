# ADR-F018-07: First-load budget raised to 180,000 bytes gzip after Teams single sign-on

**Status**: Decision (product owner, 9 Dec 2026, in chat: "Raise budget, follow-up"). **Owner**: product owner.
**Date**: 2026-12-09. **Feature**: F-018 (changes F-010's DG-08 byte budget, which stands in for NFR-PERF-02).

## Context

- **Source:** NFR-PERF-02 (NFR v1.5): standard pages load within 3 seconds for 95% of requests. F-010 FR-024 carries it.
- **Source:** F-010 DG-08 (`specs/010-web-app-shell/implementation-notes.md`, "Bundle budget"): a byte budget for the
  first-load JavaScript, set on 7 Dec 2026 as the measured size plus 20%: 144,610 × 1.2 = **173,532 bytes gzip**,
  checked by `tests/performance/bundle-size.test.ts`. It is a quick check that stays inside every feature under
  WVR-PERF-01; the 3-second measure itself is deferred to the end-to-end pass.
- **Observed (coordinator, 9 Dec 2026):** the base `chore/sdd-factory-setup` at `3a13a75e` measures **172,326** bytes
  gzip, so the features merged since F-010 have used almost all of the 20%. F-018 measures **174,097**, 565 over.
- **Observed (source maps of both builds):** F-018's own capture code in the first load is small
  (`capture-registrations.tsx`, `capture-sign-in.tsx`, `capture-paths.ts`). Most of the growth is MSAL's nested app
  authentication (`NestedAppAuthController`, `NestedAppAuthAdapter`, `BridgeProxy` and their errors). F-018's Teams
  single sign-on (FR-026) calls `createNestablePublicClientApplication` from a chunk loaded on demand, but that
  function lives in the same MSAL module as the `PublicClientApplication` every user loads, so the bundler places its
  helpers in the first load.

## Decision

1. The first-load budget becomes **180,000 bytes gzip** in `tests/performance/bundle-size.test.ts`. No other test or
   threshold changes.
2. NFR-PERF-02 itself is unchanged. The 3-second load is measured in the WVR-PERF-01 end-to-end pass.
3. Follow-up **FU-F018-01**: trim the first load before F-036 (pilot readiness) G4. Candidates: load the MSAL library
   after the first paint, or keep nested app authentication in its own module so it stays out of the first load.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Raise the byte budget to 180,000 (chosen)** | Small, honest change; F-018 closes today; the real target (3 s) is untouched | Headroom of about 4 KB; later features will reach it again |
| B. Load the MSAL library after the first paint | Takes far more than 565 bytes off the first load | Changes F-004's start-up for every user, outside F-018's tasks; needs its own sign-in tests; about half a day |

## Consequences

- Later features have about 5,800 bytes of headroom over F-018's measure. The follow-up removes the pressure.
- The end-to-end pass reports the real load time against NFR-PERF-02.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | NFR v1.5 (NFR-PERF-02) | see manifest |
| `specs/010-web-app-shell/implementation-notes.md` | "Bundle budget" (DG-08) | n/a |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | approved 9 Dec 2026 | n/a |
