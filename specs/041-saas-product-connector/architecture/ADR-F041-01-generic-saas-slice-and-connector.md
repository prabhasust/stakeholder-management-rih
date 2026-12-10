# ADR-F041-01: A generic SaaS slice and a stateless service-identity connector

**Status**: Proposed (G3). **Owner**: architect. **Date**: 2026-12-08.

## Context
SYS-017 is a generic product with no name (SIM A7, FS O19), no approved data class and a placeholder residency. CF-17 still requires a connector and mock now (NFR-INT-07).

## Decision
CON-23 implements `SaasProductPort` 1.0.0 over a two-operation REST slice (`contracts/saas-product.openapi.yaml`): cursor-paged change read and idempotent create, API key, product-side field names mapped in one file. It acts as the service, keeps no state (CF-04), and runs every send through `outbound-filter.ts`, which wraps F-002's filter with a hard deny, a ring-fence raise and a never-sent set. The create operation also takes a bounded `customFields` list, so that each field that passes the filter can be named and classed on its own. The factory is the only place the mode is read: it returns a disabled connector for sandbox/live while the location is a placeholder, and throws for a test-only list outside tests.

## Consequences
Nothing can be sent in this build. When a product is named, its interface replaces the slice through the connector specification and a CR; the port stays. Alternatives: R-01 in `research.md`.
