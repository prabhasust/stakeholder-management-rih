# ADR-004 — Refusal signals reuse existing problem types (change request CR-F009-01, CR-F009-02)

**Status**: Proposed (G3). **Date**: 2026-12-04. **Requirements**: FR-002, FR-003, FR-008, FR-010; NFR-002; API-10.

## Context

F-009 adds three refusal causes to every `/api` route: the membership is unconfirmed, the account is disabled, and a
gain needs a new token. The web app must tell the third apart without learning the reason for the others (BE-12).

## Decision

- Unconfirmed membership → 503 `identity_unavailable` (the existing type). Its title and detail become "We can't
  confirm your access right now." / "Try again in a few minutes." for every backend 503 (product owner, plan
  feedback 1 item 10, 2026-12-04), because the user is already signed in.
- Account disabled → 401 `not_signed_in` (the existing type and text, A-04).
- Gain → 401 `not_signed_in`, with `WWW-Authenticate: Bearer error="invalid_token", error_description="token_predates_change"`.
  This is the RFC 6750 parameter; no body field is added.
- No problem type, body property or route is added. `contracts/bff-access-change.openapi.yaml` is an overlay.

**CR-F009-01** (F-004 `bff-auth.openapi.yaml`, F-010 `bff-me.openapi.yaml`): additive. It adds one header value
and one documented cause of 503, and changes the 503's title and detail text (same shape). **CR-F009-02**
(environment profile): optional `directoryPickup` and `jobControl`, version 1.3.0 after F-006's 1.2.0. Both are
additive minor changes (API-10). The job-control relay routes are CR-F009-03 (ADR-006). A person approves them
with G3.

## Consequences

The web app needs one handler for `token_predates_change` (research R-11) and one changed message for a backend
503 `identity_unavailable`: "We can't confirm your access right now. Try again in a few minutes." (FR-008, FR-010,
NFR-002). The named reviewer checks its reading level at G5, as for F-010's messages.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `services/bff/src/auth/auth-decision.ts` | F-004/F-010 | `7543eefdac82` |
| `specs/010-web-app-shell/contracts/environment-profile.schema.json` | 1.1.0 | `e9ac2dac18a8` |
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
