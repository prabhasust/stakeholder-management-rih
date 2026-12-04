# Impact of spec feedback 1 — F-014

Spec gate feedback 1 changed `spec.md` and `clarifications-pending.md`. No plan, data model,
contracts, tasks or analysis exist yet for F-014, so no downstream artifact is invalidated.

| Artifact | State | Effect |
|---|---|---|
| `checklists/requirements.md` | Exists | Updated: the clarification item is ticked; iteration 3 note added |
| `governance/packs/014-stakeholder-register-and-organisation/G2-pack.md` | Exists | Updated for round 2: new hashes, marker counts (0 and 0), decided questions |
| `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` | Not written | When written (after F-013 merges), they must carry: the directory-sync service identity limited to Internal people and refused to user tokens, listed in the Constitution Check under P6 (FR-023); the person's organisation reference pointing at the unit record and the top-organisation duplicate rule (A-08, FR-008); the primary-owner audit entry and the "own" rights effects (FR-012 to FR-014); linked lists with stored status and no "open" filter, documents with type and date (FR-003, FR-004); the no-hidden-level tree rule (FR-020) |
| `governance/semantics/integration-catalogue.yaml` (human-owned) | On the base branch | The SYS-006 `acts_as` entry for the directory-sync service use must be merged in from the base before G3 |
| SIM 3.2 inventory text (baseline, human-owned) | Unchanged | Updated by its owner at the next baseline refresh; carried to G7 |
| Assessments before G3 | Not written | D14 must confirm FR-020's rule under FS-ACC-03 and FS-ACC-04; D11 connector and mock specifications must include the CON-08 service-identity use and its refusals |
| F-016 brief | Unchanged | F-016 carries "history shows the name that applied on the day" (SYN 7.4, SYN-ORG-04) |
| F-021 to F-024 briefs | Unchanged | Each defines which status values count as "open" and may add the "open" filter on the record page |
