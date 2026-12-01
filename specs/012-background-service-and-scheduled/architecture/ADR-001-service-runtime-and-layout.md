# ADR-001 (F-012): Service runtime and layout for the background service

**Status**: Proposed (G3) | **Date**: 2026-12-01 | **Owner**: tech lead

## Context
The radar backend row "Service language and runtime" says: choose by ADR, TypeScript on Node.js or C# on .NET (`technology-radar.yaml` v2.7.0). The background service must reuse the F-002 connector and mock frameworks, which are TypeScript. BE-03 asks for api → domain → ports layers; BE-05 for one service template.

## Decision
- TypeScript `5.9.3` strict, Node.js `24.18.0`, npm `11.16.0`, as pinned in `package.json`.
- HTTP with `node:http` (as the F-002 mock-control server); no web framework.
- Layout `services/background/src/{api,domain,domain/ports,adapters,jobs}` with `main.ts` as the only place adapters are wired to ports. `main.ts` takes the `CallerVerifier` as a required argument; the mock-token verifier is not in the service (it is in `tests/stand-ins/`), and `main.ts` refuses to start in a client environment profile with it or with the `simulation` trigger rule (DEC-F012-06). This layout is the proposed template for `services/bff` as well (BE-05).
- Hosting is not decided here; the code is host-neutral (F-011 chooses Container Apps, App Service or Functions by ADR).

## Consequences
One language for web, services, connectors and mocks. No new dependency. Request validation is hand-written against the contract (as F-002 did), which keeps the code readable but needs a contract-shape test per operation.

## Alternatives
C# on .NET (second language; framework rewrite). Fastify or Express (new dependency, not on the radar).

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
