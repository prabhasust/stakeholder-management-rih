# Open items after the plan (F-015)

Each item has options, a recommendation, an owner and the gate that decides it. None is marked as satisfied.

| ID | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| DEC-F015-01 | `sdd/F-015` is 173 commits behind the base; F-016 and F-051 are not in its tree | (a) coordinator merges `chore/sdd-factory-setup` into `sdd/F-015`; (b) re-create the branch from the base and replay the F-015 commits | (a), before `/speckit.tasks`; resolve `docs/architecture/architecture.md` by keeping the base text plus §16 | coordinator | before tasks; at the latest G4 |
| DEC-F015-02 | Dataverse rule answering `HasHiddenLinksWithoutRole` (ADR-F015-03) | (a) approve, review the real rule before build, sandbox test by a person; (b) drop FR-012 case (b) | (a) | security lead (WVR-001) | G3 for the ADR; before any sandbox build |
| DEC-F015-03 | `suggestedPerson` column and RS-21 in Dataverse (ADR-F015-04) | (a) approve, review before build; (b) backend-only check (does not bind reports or AI sources) | (a) | security lead, compliance owner | G3 for the ADR; before any sandbox build |
| DEC-F015-04 | a six record type with no record in the seed | (a) the step adds one record of that type (rule in data-model §5); (b) stop | (a) | implementer; reviewed at G4 | G4 |
| DEC-F015-05 | REG-003, REG-004 applicability (profiling view of the lens and of suggestions) | (a) not profiling: a filter over records the user may open; (b) profiling: add notices and limits | (a), compliance owner decides | compliance owner | G3 |
| DEC-F015-06 | who holds the cost-owner role for the pilot | (a) product owner; (b) another named person | (a) (assumed) | G3 approver | G3 |
| P-12 | count tiles follow the lens | (a) follow, with "with the chosen role"; (b) stay unfiltered | (a) | product owner | G3 |
| OI-F015-08 | role-filtered lists at scale (F-021 to F-024) | (a) CON-08 list option `linkedRoleIn`; (b) OData `any()` once proved in sandbox; (c) keep the backend set with its 5,000 ceiling | decide in F-021's plan | architect | F-021 plan |
| P5 | the OpenAPI contract was not machine-parsed in this run | — | TS-01 is the first task | implementer | first task |
