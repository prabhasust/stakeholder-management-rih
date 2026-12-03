# F-008 handoff to people

**Status: Needs input.** What a person must do, what this feature left to others, and what this run did not finish.

## (a) Person actions

| Action | Owner | When |
|---|---|---|
| Import rule `security-domain-imports-nothing-outward` is present on the base branch (it is: **Observed**, `.dependency-cruiser.cjs`) — keep it there | Tech lead | Always |
| Install Spectral (OD-4) and add the override in `.spectral.yaml` for copied vendor interfaces; then run the contract lint (T111's held step) | Tech lead | Before the contract lint |
| ~~Approve the four CON-12 register entries (CR-F008-02, OD-2) and confirm each Graph fact in ADR-003 (OD-3)~~ **Done 2026-12-03** (convergence feedback 1) | Security lead, architect | Done |
| **Done (convergence feedback 3).** The review of the F-004 identity seed is recorded as `governance/approvals/004-sign-in-with-entra/directory-review-GEN-004.yaml` (human-owned, written by the product owner). The pack is 2.3.0 (F-005 and F-008 each raised 2.1.0 to 2.2.0; the merge raised it to 2.3.0) and the seed id stays GEN-004; `generation-log.json` records the review hash and the all-mocks start passes | Product owner (named directory seed reviewer) | Done |
| Add the nine terms (support administrator, elevation, security event, alert, audit event, sensitivity label, retention label, client approver, approver group) to the glossary (P-02) | Glossary owners | Before G5 |
| `features.yml`: add F-005 (OD-1), F-004 and F-003 to F-008's `depends_on`; add F-008 to F-009's `depends_on`; add F-034's access-report page to its brief (D-Q4); add briefs for the producers of the other event types | Product owner | Next replanning |
| Add a secret scan to the pipeline (a workflow under `pipeline/proposed/` is for a person to install) | Tech lead | Before release |
| CR-F008-05: F-009 and F-043 read the event detail key `refusal`, not `reason`. Tell both features | Product owner | Before either builds |
| CR-F008-04 / P-16: decide the baseline change for the list of refused approval attempts (SIM 5.3 has none) | Product owner, security lead | Before live |
| P-10: ask the client to confirm its tool reports the approver's groups | Security lead | Before live |
| Apply `infra/dataverse/proposed/srih-security-tables.md` after F-005 merges (CR-F008-03) | Architect | After F-005 |
| Place `infra/profiles/proposed/security-settings.simulation.json` under `environments/` and set `SRIH_SECURITY_SETTINGS` | Tech lead | To run the jobs |

## (b) Out of scope here, and who carries it

| ID | Carrier |
|---|---|
| FS-ACC-07, FS-DOC-04 | F-007 (when a label changes) and F-024 (labels on upload); this feature supplies the label operation, not built in this run |
| FS-ACC-03 | **No carrier yet.** It appears only under the spec's "Terms used" (analysis L3), not in the Scope coverage table. It is not claimed as covered. The next revision of the spec should name a carrier |
| FS-ACC-08, NFR-RF-05 | F-006 (restricted-read, export and change logging; "who saw what") |
| NFR-DAT-04, NFR-DAT-05 | The new records retention, legal hold and disposal feature (D-Q5) |
| NFR-INT-01, NFR-INT-12, SIM-CON-09 | The client environment, at release (certification before live) |
| NFR-SEC-A13 | Open item N24 (client identity team) |
| NFR-SEC-L04 | Client platform evidence |
| NFR-SEC-S08 | Open item OI-4 (product owner, next replanning) |
| SIM-MCK-02 | F-011 (hosting the mock hub) |
| SYN-SEED-06 | F-019 (assistant mock seed) |

## (c) Ring-fencing test pack: surfaces F-006 must add

GTE-RF-01 is `not_built` here. F-006 adds these surfaces to its ring-fencing test pack: the elevation read (`GET /v1/elevation-requests/{id}`: requester or compliance reviewer only, others get 404); the access report (compliance reviewer only, refusal logged); the end-early route; the elevation check answer (`scopes`, `levels`) that F-009 enforces; a document's labels (visible to anyone who may see the record, D-LBL; CON-12 not built). F-006 must also send `adminRole=` on `record.read` and `door=…;requestId=…` on every `access.denied` it sends.

## (d) Not finished in this run, and why

| Tasks | Why |
|---|---|
| T086 to T096 (CON-12, audit and labels mock, forward job, label mapping) | Released at convergence feedback 1 (OD-2 and OD-3 done); see `implementation-notes.md` for what was built |
| T097 | Written as a handoff only (`sandbox-handoff.md`) |
| T098, T099, T102 (start-local registration, three-mock start test) | Need the `sys-010` mock, which is not built; `scripts/start-local.ts` does not mount the mocks |
| T101 | Test covers the CON-13 and CON-14 specifications (and both mock specs); the CON-12 specification waits for T095 |
| T110 | Needs all three mocks |
| T112 | Needs start-local to mount the mocks |
| T104 to T107, T124 (Dataverse adapters) | Built in convergence feedback 4 (CR-F008-03 approved; the four tables are in CON-08's contract, the canonical model and the records mock). Person actions that remain: apply `infra/dataverse/proposed/srih-security-tables.md`; ask the architect to set an alternate key on `requestId`, `stepId`, `eventKey` and `feed` in the real tables (the adapters look before they write, so a second writer at the same instant is only stopped by a key); run UAT-014 against the real role. The mock's rule RS-14 is a copy, not proof. The hub service runs CON-08 as a signed-in identity, so the production wiring of `callContext` (on-behalf-of or an approved service account) is a decision for the code gate |
| `hub_admin` (data-model `AdminRole`, staff persona) | F-006 names the role `hub_administrator`; convergence feedback 4 renamed only `ust_support_admin` to `support_admin` as asked. A person decides whether `hub_admin` should follow (it appears in the approved spec text) |
| T111 contract lint | Held on Spectral (OD-4) |

## (e) Found, not caused by F-008

dependency-cruiser's `no-circular-dependencies` rule reports a cycle between `mocks/shared/run-manager.ts` and `mocks/shared/status.ts` (F-002 code, unchanged here). `tests/security/f008-boundary.test.ts` checks the boundary rules only and leaves that rule out. A person decides whether F-002 fixes it.
