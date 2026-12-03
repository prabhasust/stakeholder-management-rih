# ADR-001 — Confirmed groups: token groups narrowed by a membership record

**Status**: Proposed (F-009 plan, for the architect and security lead at G3). **Date**: 2026-12-04.
**Requirements**: FR-001 to FR-007, FR-010, NFR-001; F-006 D2 and FR-032.

## Context

F-006 decides access on the token's `groups` claim, with no per-request directory call (D2). A token keeps its
groups until it expires: 30 minutes in the mock, and 60 to 90 minutes for a real token (**Assumption**, confirmed by
a person in sandbox). The hour (FS-ACC-09) must hold for losses and gains, and access must fail closed when
membership is not confirmed (FR-010, P7).

## Decision

The backend holds a **membership record** from the last successful directory pick-up (ADR-002). On every request,
`confirmMembership` refuses when the record is too old (503: `now − readAt ≥ membershipMaxAgeMinutes`, where
`readAt` is the moment the successful run **started**, before its first group request; plan feedback 1, Blocking 1)
or the account is disabled (401, including a disabled account kept after it left every group). It passes on
**confirmed groups** = token groups ∩ record groups. It asks for a new token (401 with
`error_description="token_predates_change"`) when the record saw a gain after the token was issued. Every later
check uses the confirmed groups (data-model §3).

## Consequences

- Groups still come only from the token (D2 kept); the record only narrows them. No per-request directory call.
- A loss applies at the next read (≤ `everyMinutes`). A gain applies at the next read plus one silent token renewal.
- The F-004 verifier returns `iat`. `decideAuthOutcome` gains a dependency. This is one seam, named in
  `contracts/directory-access-port.md` §3.
- A group not in `directoryPickup.groupIds` is never confirmed, so it grants nothing.
- Because `readAt` is the run start, a slow or throttled run cannot stretch the hour: no membership is served
  60 minutes or more after the run that read it began.
- Job-control requests take the same step through the backend's relay (ADR-006).

## Alternatives rejected

Token lifetime only (misses the hour); deciding on record groups instead of the token (breaks F-006 D2); a
per-request directory call (breaks D2); relying on CAE or token lifetime policy (not modelled, licence-dependent).
See research R-01.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `sdd/F-006:specs/006-access-model/spec.md` | F-006 (D2, FR-032) | `96fd3dc3aafd` |
| `services/bff/src/auth/auth-decision.ts` | F-004/F-010 | `7543eefdac82` |
