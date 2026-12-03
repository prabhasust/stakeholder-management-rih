# Cost model (D13): Document Store Connector (F-007)

**Ready for review.** Draft for the cost owner (`cost-owner`, `licence-consumption-register.yaml`). The agent never invents a price or decides accounting treatment (P14).

## 1. Build cost

Engineering effort only: the connector, the documents mock, the BFF documents gateway, the generator extension and seeds, and the tests. No paid tool, service or licence is used to build it. No new package (the contract validation packages are F-005's, ADR-003 there).

## 2. Run cost over three years

| Line | Year 1 | Year 2 | Year 3 | Why |
|---|---|---|---|---|
| Simulated mode (local and CI) | 0 | 0 | 0 | Runs on existing workstations and the existing CI runner; synthetic data only. Zero because nothing new is consumed |
| Sandbox (UST simulation tenant) | 0 new | 0 new | 0 new | The tenant's existing Microsoft 365 licences include SharePoint (SIM §4.2); a person runs it |
| SharePoint storage in a client environment | existing LIC-001 (Microsoft 365, `to_confirm`) | same | same | SharePoint is part of the Microsoft 365 licence; storage volume follows the Documents count (SYN §9.1: 2,000 in the Local pack) and grows with the client's use. No new licence type |
| CON-12 `assignSensitivityLabel` calls caused by F-007's stores and moves | metered per call (F-008: USD 0.00185 a call, `monthlyLabelCallCap`) | same | same | Owned and capped by F-008 (OD-3 decision 4). F-007 adds calls (one per store and per move); zero in simulated mode |
| Azure hosting of the BFF | existing LIC-007 | same | same | F-007 runs inside the existing BFF; no new resource |

## 3. Proposed class (finance confirms)

Connector, mock and generator work: **build** (new capability). No run line of its own.

## 4. Usage caps

No new cap. Label calls are capped by F-008's `monthlyLabelCallCap`; a store or move that meets the cap gets `stored_label_not_applied` / `moved_label_not_applied` (or an incomplete cross-scope move), reported to the caller.

## 5. Rollback cost

Revert the feature's merge commit: removes the connector, mock, gateway, settings and generator extension, and restores pack `2.2.0` and its 24 seeds (generated files in the repository) in the same revert. The optional `driveId` field leaves with it; no stored record depends on it in this build. No tenant, store, schema or cloud resource is changed in simulated mode, so nothing is migrated back. In a sandbox where a person ran folder set-up, the libraries and folders stay until a person removes them; they hold synthetic data only.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/standards/finops-cost-standard.md` | 2.7.0 | `bdc75aea7663` |
| `sdd/F-008` `connectors/audit-labels/SPEC.md` §6 (observed with `git show`) | commit `952834f3e680` | git blob `7e7d2c55ed69` (not a SHA-256: the file is not in this checkout) |
