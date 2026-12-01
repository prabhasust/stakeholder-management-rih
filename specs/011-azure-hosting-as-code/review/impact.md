# Impact of G3 feedback 1 on other artifacts

Feature: F-011 Azure hosting as code. Feedback: `review/plan-feedback-1.md` (2026-12-01). It adds to the carry-overs of G2 feedback 1 and 2; those still hold.

## Downstream artifacts in this feature

| Artifact | State | What changed or must be redone |
|---|---|---|
| `spec.md` | Edited; hash `9847645c67e2`; re-approved at this gate | Decisions D-12 to D-24; list in `checklists/spec-changes.md` |
| `plan.md`, `research.md` (R-10, R-14), `data-model.md`, `contracts/` (three schemas, `commands.md`), `quickstart.md`, `architecture/` (feature file, ADR-002, ADR-003, ADR-006), `threat-model.md`, `test-strategy.md` (TS-44 to TS-47 new), `nfr-verification-plan.md`, `cost-model.md`, `ring-fencing-residency.md`, `docs/architecture/architecture.md` section 8 | Updated in this round | Cite the new spec hash; agree on `securityReaders`, `recoveryResourceNames`, `importedCertificates`, the three new reason codes, and zone and private endpoint counts by kind |
| `checklists/whole-feature.md`, `open-items.md`, `spec-changes.md` | Regenerated | 47 of 48 items ticked; FUP-01 to FUP-06 remain a person's |
| G3 pack | Regenerated | Hashes and the list of decisions and follow-ups match the current files |
| `tasks.md`, `analysis.md` | Do not exist yet | The tasks stage must carry TS-44 to TS-47, the three schema fields, the three reason codes, the `--recovery` option and `CERTIFICATE PENDING` |
| G2 approval record and G2 pack | Stale for the spec | Expected at this gate (A: "some earlier approvals are expected to be stale"); the person re-approves with G3 |

## Outside this feature (for a person)

- **Replanning (list for the product owner):** the deployment feature (with drift detection and failed-deployment handling); the mock package items (image definition, health endpoint, vault read of the mock key); the tenant-side access set-up; the BFF feature. Each gets a feature ID then (spec P-07).
- **Standard's owner:** a note that AZ-15 and FO-12 say "every" resource (FUP-01).
- **F-008:** told that the hosting gives only the workspace for security events and that it owns sending them to CON-13 (FUP-06).
- **Cost owner:** unit prices before the deployment feature reaches its plan gate; nothing is deployed before then (FUP-02).
- **Glossary (P-01):** unchanged, four proposed terms.
