# Open checklist items needing a person's action (F-004)

**Ready for review** — all 44 items in `requirements-quality.md` are ticked. At G3 feedback #1 (2026-12-01)
the product owner, who also holds the tech lead, security lead and architect roles under WVR-001, decided
the 16 that were open. Three of those decisions leave an action that only a person can do. They are listed
here with options and a recommendation, so none is silent. Owners follow the plan's "Decisions for G3".

| Item | What remains | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| CHK043 | "Hub user", "hub group", "seeded user" and "mock token" carry requirements and are defined in the spec for now (decided, option B), but are not in the approved glossary | A: the glossary owner adds them before G5. B: leave them in the spec only. C: replace them with approved terms (none fits) | A, as decided | Glossary term owners | Before G5 |
| CHK044 | The invented name list (O-03, Q10, DG-07) is due before G4; the tasks for FR-024 to FR-033 are ordered last so the rest of F-004 is not blocked (decided, options B and C). Nothing that signs in a seeded account can run until the list and the review record (DG-17) exist | A: the product owner gives a calendar date. B: keep "before G4" (decided) | B, as decided | Product owner | Before G4 |
| CHK042 | Until DG-10 records SYS-001 residency in the catalogue, FR-016's location check compares only the value the profile declares (decided, option B; known limit in the plan and `ring-fencing-residency.md`) | A: compare the profile value with the catalogue and refuse on a mismatch or a placeholder, once DG-10 is recorded. B: profile value only (decided for now) | A as soon as DG-10 is decided | Architect | G3 (DG-10) |

Other decisions still open in the plan's "Decisions for G3" table (DG-03, DG-05, DG-06, DG-08, DG-12, DG-13,
DG-14, DG-15, DG-25 and the register entries of O-01) are not checklist items; each has an owner and a gate
there.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/review/plan-feedback-1.md` | G3 feedback #1, 2026-12-01 | `1c9634360db2` |
| `specs/004-sign-in-with-entra/plan.md` | G3, after feedback #1 | `dba33ee824d6` |
| `specs/004-sign-in-with-entra/checklists/requirements-quality.md` | G3, after feedback #1 | `e929afcc647b` |
