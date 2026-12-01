# F-003 Feature Architecture

**Status:** Proposal for G3

## Goals and scope

F-003 generates one deterministic synthetic-data pack and derives seeds for data-holding mocks. It does not add a runtime service, public API, external call or mock loader.

## Containers

| Container | Purpose | Technology | Processing location | Owner |
|---|---|---|---|---|
| `data/synthetic` | Source facts, fixed configuration and generated seeds | TypeScript strict-mode build files | Developer workstation or CI runner | Synthetic-data maintainer |
| Pack generator | Validate and derive pack assets deterministically | TypeScript, pinned at G3 | Developer workstation or CI runner | Synthetic-data maintainer |
| F-002 mock loader | Load approved seed files into isolated mock runs | Existing F-002 component | Developer workstation or CI runner | Mock maintainer |

## Context

```mermaid
flowchart LR
  Maintainer["Synthetic-data maintainer"] --> Generator["F-003 pack generator"]
  Generator --> Pack["Synthetic data pack"]
  Generator --> Seeds["Mock seed files"]
  Seeds --> Loader["F-002 mock seed loader"]
  Loader --> Mocks["Catalogue data-holding mocks"]
  Reviewer["Domain reviewer"] --> Pack
```

## Data flow and trust boundaries

| Flow | From -> to | Data classes | Boundary | Control |
|---|---|---|---|---|
| Source facts/config | Maintainer -> generator | public, general-personal, sensitive or restricted synthetic | Repository-only | Source/check-date validation |
| Generated pack | Generator -> repository | Synthetic fields | Repository-only | JSON Schema, safety checks, no prohibited identifiers |
| Seed derivation | Pack -> F-002 mock loader | Same approved item classes | Local/CI loopback | Pack-version reconciliation and access metadata |
| Answer key | Generator -> test/review artifact | general-personal, opinion, test-only | Repository-only | Excluded from hub and mock business data |

## Happy sequence

```mermaid
sequenceDiagram
  participant Maintainer
  participant Generator
  participant Schema
  participant Loader
  Maintainer->>Generator: fixed config and seed
  Generator->>Schema: validate pack and seed contracts
  Schema-->>Generator: valid
  Generator->>Generator: safety checks and reconciliation
  Generator-->>Maintainer: pack and seed files
  Maintainer->>Loader: load seed
  Loader-->>Maintainer: isolated ready run
```

## Failure sequence

```mermaid
sequenceDiagram
  participant Maintainer
  participant Generator
  participant Reviewer
  Maintainer->>Generator: fixed config and seed
  Generator->>Generator: find missing source, forbidden data or mismatch
  Generator-->>Maintainer: refuse output
  Generator-->>Reviewer: validation report
  alt Missing fictional phone range
    Generator-->>Maintainer: omit phone and mark incomplete
  end
```

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-003 spec | Revised draft | `694a649f2e71` |
| F-002 plan | F-002 draft | `03b84aa6cf4f` |
| Synthetic Data Specification | v1.3 | `dcb73641ab2f` |
