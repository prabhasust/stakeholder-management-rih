# ADR-F045-01: The watch read is one F-012 job with its own listed, least-permission store identity

**Status**: Proposed (architect and security lead, G3). **Date**: 2026-12-18. **Feature**: F-045. **Decision**:
DEC-F045-01, DEC-F045-17. **Change requests**: CR-F045-02, CR-F045-08. **Blocked by**: OI-F045-SVC (Catalogue owner).

## Context

FR-001 needs a read with no user present that stores public watch items and keeps a read position, and nothing else
(spec feedback 2, ruling 2; NFR-SEC-A11). P6: work without a user uses a listed, least-privilege service identity.
The Catalogue SYS-006 `acts_as` lists two no-user uses today (**Observed**, `integration-catalogue.yaml` 2.7.0).

## Decision

- The read is the F-012 job `policy-watch-read` (`contracts/policy-watch-ports.md` §1), one work item per item source
  per run, so the read position is saved only after every item of the run is stored.
- CON-15 acts as its own persona (ADR-F037-02). CON-08 acts as a new persona `MOCK-RECORDS-POLICY-WATCH-PERSONA`
  through `createPolicyWatchCallContext()`, which the port accepts for three operations only.
- The records mock enforces the exact set (RS-W1): read and write `srih_watchitem` (fields of data-model §1.1 only) and
  `srih_watchreadposition`; every other table refused before the store is read, and each call recorded with its persona
  (RS-W6).
- The job declares `listedServiceUseByConnector: {"CON-08": "the policy watch read"}`. F-012 refuses to register it
  until the Catalogue's SYS-006 `acts_as` contains that text, so nothing runs while OI-F045-SVC is open.
- Live identity (a managed identity with a Dataverse security role on the two tables only) is designed, not built.

## Consequences

- The feature cannot be served in full by the started system until the Catalogue owner lists the use. This is the
  intended fail-closed behaviour and a G3 condition.
- No code path with no user can read people, issues, links, decisions or receipts (type, port and mock rule).

## Alternatives considered

1. Reuse the directory-sync identity: broader, and its listing says "nothing else".
2. Run as a seeded user: P6, no user is present.
3. Restrict in job code only: not enforced where the data is.
