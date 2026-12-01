# Architecture (D10): Azure Hosting as Code (F-011)

**Status:** Proposal for G3.

The system-level views for this feature are kept in one place so they do not drift:
[`docs/architecture/architecture.md`](../../../docs/architecture/architecture.md), section 8:

| View | Section |
|---|---|
| Context (person, profile, check, describe, Azure) | 8.1 |
| Containers per environment and the mock hub, with trust boundaries B1 to B6 | 8.2 |
| Processing locations | 8.3 |
| Flows F-1 to F-6, each with a text sequence diagram and its failure path (F-6: entry point certificate, two passes) | 8.4 |
| Rollback | 8.5 |

## Component view: the profile check

```text
scripts/check-profile.ts (CLI, exit codes 0 / 1 / 2 / 64)
  └─ scripts/profile-check/check-profile.ts   order: read → value shapes → schema → rules → result
       ├─ value-shapes.ts     secret-value, identifier-shaped-value (never echo)
       ├─ schema-subset.ts    field-unknown, field-missing, value-not-allowed, region codes
       └─ rules.ts            one function per rule: FR-006, FR-008, FR-009 (resource names, environment
                              names, served environments), FR-010, FR-013, FR-015 (working hours by
                              type, hub hours cover served environments), FR-016, FR-021, FR-025, FR-027
```

## Component view: the templates

```text
infra/environment.bicep (subscription scope)        infra/mock-hub.bicep (subscription scope)
  resource group, G-06 deploying identity rights      resource group, G-09 deploying identity rights
  └─ modules: network, private-dns, log-store,        └─ modules: network, private-dns, log-store,
     key-vault, container-registry,                      key-vault, container-registry,
     container-apps-environment, component ×3,           container-apps-environment, component ×1,
     entry-point (second pass only), budget,             budget, people-access,
     people-access, deploying-identity-rights,           deploying-identity-rights, mock-key-grant
     mock-hub-link
  private-dns: default-domain zone (entry point to backends), hub-link zones, private-posture zones
```

Counts of zones and private endpoints by kind: plan "Private DNS zones and private endpoints, by kind".
The deploying identity is a service principal (PD-08); the entry point certificate flow is in plan
"Entry point certificate flow" and system-level flow F-6 (section 8.4).

ADRs: [ADR-001](./ADR-001-container-apps-hosting.md), [ADR-002](./ADR-002-regional-application-gateway-entry-point.md),
[ADR-003](./ADR-003-thin-templates-one-parameters-file.md), [ADR-004](./ADR-004-schema-subset-validator.md),
[ADR-005](./ADR-005-bicep-cli-development-tool.md), [ADR-006](./ADR-006-mock-hub-private-endpoints.md).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `docs/architecture/architecture.md` | Updated in this change (was `967b5bfe5500`) | Same change |
