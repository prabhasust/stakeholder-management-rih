# ADR-F050-02: Trust facts are worked out by the backend; the ring fence stays on the server

**Status**: Proposed (G3) | **Date**: 2026-12-06 | **Deciders**: architect (G3); security lead and compliance owner consulted (D14) | **Feature**: F-050

## Context

FR-017 needs, on every record surface, who can see the record in plain words for its ring fence and level (Q1,
assumed - pending review, accepted at G2), where it came from, and whether a person checked it. A-05 asked the plan to
confirm whether the ring fence reaches the web app. **Observed**: it does not; F-013 and F-014 contracts say "Scope is
never returned (FS 9.6)".

## Decision

1. Every record view gains a required `trust` object (`contracts/trust-facts.openapi.yaml#/components/schemas/TrustFacts`):
   `whoCanSee`, `source`, `sourceLink`, `checked`, `unverified`, `aiSuggestedFields`.
2. The backend resolves `whoCanSee` from the profile setting `trustStrip.whoCanSee` (a top-level, backend-only block; the `shell` block is copied
   to the browser, so the setting is not there) keyed by the record's
   (ring fence, sensitivity) pair, which it already reads for F-006's access decision. Missing setting, row or unknown
   ring fence → the fixed fallback phrase. The loader refuses a phrase containing "scope" or a scope code.
3. `source` and `checked` are derived from structured fields only (`data-model.md` §3.2, §3.3). The free-text `source`
   field is not used.
4. Applied by CR-F050-02 (F-013 `RecordView`, records-bff 1.1.0) and CR-F050-03 (F-014 views and cards, register-bff
   1.1.0). One shared module, `services/bff/src/records/trust-facts.ts`, used by both door families.

## Consequences

- No scope code is ever sent to the browser (FS §9.6, P7); the phrase is words only and grants nothing.
- No extra store call. Merged doors send `sourceLink: null` and `aiSuggestedFields: []`; later features fill them after
  their own reads as the user.
- Every reply grows by about 150 bytes; within the existing reply limits.

## Alternatives considered

Send the scope code and map it in the browser (puts the forbidden word on the wire); level-only phrases with no API
change (option B in the spec review; not the option accepted at G2); a separate "trust" door (a new door, out of scope).

## Sources

FR-017, FR-018, Q1, A-05 (spec `4a1df4f60cc9`); `records-bff.openapi.yaml` `5d03cbf76fe9`; `register-bff.openapi.yaml`
`122511091703`; constitution 1.4.0 P7.
