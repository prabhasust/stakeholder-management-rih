# Open items after the plan (F-015)

Each item has options, a recommendation, an owner and the gate that decides it. None is marked as satisfied.

| ID | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| DEC-F015-02 | Dataverse rule answering `HasHiddenLinksWithoutRole` (ADR-F015-03) | (a) approve, review the real rule before build, sandbox test by a person; (b) drop FR-012 case (b) | (a) | security lead (WVR-001) | G3 for the ADR; before any sandbox build |
| DEC-F015-03 | `suggestedPerson` column, RS-21, its write refusals and the scope-change action in Dataverse (ADR-F015-04) | (a) approve, review before build; (b) backend-only check (does not bind reports or AI sources) | (a) | security lead, compliance owner | G3 for the ADR; before any sandbox build |
| DEC-F015-05 | REG-003, REG-004 applicability (profiling view of the lens and of suggestions) | (a) not profiling: a filter over records the user may open; (b) profiling: add notices and limits | (a), compliance owner decides | compliance owner | G3 |
| OI-F015-08 | role-filtered lists at scale (F-021 to F-024) | (a) CON-08 list option `linkedRoleIn`; (b) OData `any()` once proved in sandbox; (c) keep the backend set with its 5,000 ceiling | decide in F-021's plan | architect | F-021 plan |
| P5 | the contract parses and its `$ref`s resolve, but Spectral with `.spectral.yaml` has not run (permission) | (a) a person runs `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/015-role-lens/contracts/role-lens-bff.openapi.yaml --ruleset .spectral.yaml`; (b) CI runs it on the pull request | (a) before G3, else (b) | G3 approver | G3 |

**Answered since the first plan** (plan feedback 1): DEC-F015-01 done (`9c46ed07`); DEC-F015-04 closed (all six types
are in the seed); DEC-F015-06 and P-12 confirmed by the coordinator under DLG-001. **DEC-F015-05 is the one item for
the owner.**
