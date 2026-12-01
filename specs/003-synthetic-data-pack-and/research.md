# Phase 0 Research

## Decision: deterministic build-time generator

**Source:** SYN-PRN-07 and SIM-DAT-04 require identical rebuilds. Use fixed configuration, fixed seed and canonical file serialization.

**Alternatives considered:** Hand-maintained seeds cannot prove pack-wide alignment. Runtime random generation cannot be reproducible.

## Decision: reuse F-002 seed loading

**Source:** F-003 brief and SYN-SEED-01 to SYN-SEED-06. F-002 owns seed loading and reset.

**Alternatives considered:** A second loader would duplicate F-002 behavior and violate scope.

## Decision: JSON Schema for data contracts

**Source:** P5 and GTE-ARCH-03. JSON Schema is appropriate for build-time files; F-003 has no public HTTP endpoint.

## Decision: approved outside-AI build-time writing agent, no runtime AI

**Source:** FR-023 and SYN-GEN-01 to SYN-GEN-07. Product-owner feedback 1 selects build-time writing by the approved coding agent. The agent is an outside AI service not hosted in Australia. Prompts carry real organisation names and only public facts from the world-facts file, with no client information. It is not used in the hub or mocks at runtime. Static output must receive named-person review before use.

## Resolved plan choices

- Node.js 24.18.0, npm 11.16.0, TypeScript 5.9.3 and the repository package pins are recorded in plan.md.
- The exact generator and validator commands are recorded in plan.md and quickstart.md.
- Data writing uses the approved outside build-time coding agent, not a runtime or Australian-hosted hub AI service.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| F-003 spec | Revised draft | `694a649f2e71` |
| F-002 plan | F-002 draft | `03b84aa6cf4f` |
| Synthetic Data Specification | v1.3 | `dcb73641ab2f` |
