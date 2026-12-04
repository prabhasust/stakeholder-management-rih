# ADR-005 — Identity mock change operation, engine intakes and the PAM-to-identity bridge

**Status**: Proposed (G3). **Date**: 2026-12-04. **Requirements**: FR-014, FR-016, FR-017, FR-027; SIM 5.16, SIM 5.3.

## Context

The identity mock lists the change operation as left out (Observed). The scenario engine sends `identity.change`
and `pam.request`, but no intake is registered for SYS-001 or SYS-012 (Observed: 501, `target-not-present`). The
engine's actions carry only `{user}` (and `scope` for a mover), and F-043's event schema is approved. The PAM mock
records support-group changes but does not tell the identity mock (its `SPEC.md:70` leaves this to F-009).

## Decision

1. A mock-control route `POST /runs/{runId}/directory-changes` applies one step (enable, disable, add or remove a
   membership) for a seeded user. It is logged and undone on reset (contract
   `identity-mock-directory-changes.openapi.yaml`).
2. An engine intake for SYS-001 resolves `joiner | mover | leaver` for a user to the one **planned change** in
   `sys-001-changes.json` and applies its steps. F-043's schema is unchanged.
3. An engine intake for SYS-012 `pam.request` in the PAM mock: additive, with F-008's rules and lifecycle unchanged.
4. An optional `onSupportGroupChange` hook on the PAM mock, wired by `start-local` and the integration harness to
   `applyDirectoryChange`. It runs mock to mock, in simulated mode only. It is not called in `removal_fails`.

## Consequences

Mock version 1.1.0 (D15 delta: `mock-specification-identity-f009.md`). The PAM mock's own D15 gains one row: the
F-008 owner is told, and nothing in F-008's contract changes. A mock never ships (GTE-INT-02).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `mocks/scenario-engine/event-catalogue.ts` | F-043 | `0799493726f0` |
| `mocks/sys-012-privileged-access/state.ts` | F-008 | `783d39377855` |
| `specs/004-sign-in-with-entra/mock-specification-identity.md` | 1.0.0 | `67eda0b535e1` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 (SIM 5.3, 5.16) | `8c40d051c99b` |
