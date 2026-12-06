# Open items and plan decisions: F-051

**Needs input.** Each open item names its owner and the gate by which it is decided. None is marked as satisfied.

## Open items

| Id | Item | Options | Recommendation | Owner | Due |
|---|---|---|---|---|---|
| OI-F051-01 | **Source conflict.** FS §9.2 (`button.primary.case`: "Capitals, as on the site"), FS §9.5 ("Primary button: Green, capitals") and FS §9.4 S1 ("LOG AN INTERACTION") against FR-032 (owner P-01, sentence case, G2-approved) | A: record a baseline change note for FS §9.2, §9.5 and S1 (sentence case). B: reverse FR-032 (one token value, ADR-F051-02) | A. The owner decided it; the plan follows the approved spec and the change is reversible | Product owner with the baseline owner | G5 |
| OI-F051-02 | F-021 and F-023 take the board and the matrix (`review/moved-out.md`) | A: add to their briefs. B: a later design-system feature | A | Product owner (roadmap, `features.yml`) | Before F-021 specify |
| OI-F051-03 | Contracts not machine-parsed at plan time (no permission to run a parser in this session) | — | TS-01 is the first task of phase 1 (Story 0 contracts) and of phase 2 (family contracts); any finding is fixed before other work | Tech lead | G4 (task order) |
| OI-F051-04 | D14 confirmation for the drawer, feed card and Home rows | Confirm / ask for changes | Confirm (`ring-fencing-residency.md`) | Compliance owner | G3 |
| OI-F051-05 | REG-004 (profiling, To confirm) | Not engaged by F-051 / engaged | Not engaged; re-check at F-025 and F-035 | Compliance owner | G3 |
| OI-F051-06 | Pack version order (F-028 and others may also raise it) | Next free minor at build time | As stated (R-15) | Coordinator (DLG-001) | Implement |
| OI-F051-07 | Glossary: "work item", "table twin", "reference date", "Home card", "header control" proposed | Add / reject | Add | Glossary owner | G5 |
| OI-F051-08 | BRU-14 on F-025's sentiment form (A-05) | F-025 shows it too / not | F-025 shows it | Product owner | F-025 specify |
| OI-F051-09 | Sign-in mark letter when web settings are not loaded before sign-in (R-11) | Letter from the fixed `h1` name / from `appName` | Use `appName` when loaded, else "S" | Tech lead | G4 |

## Plan decisions (Proposed; approved with the plan at G3)

| Id | Decision | Where |
|---|---|---|
| DEC-F051-01 | Board and matrix moved out (42 > 40 tasks) | R-01; `review/moved-out.md` |
| DEC-F051-02 | Sentence case and type roles as tokens; contract 2.1.0 | R-02, R-03; ADR-F051-02; CR-F051-01 |
| DEC-F051-03 | Product mark drawn from tokens; same test id and accessible name as the old logo | R-04 |
| DEC-F051-04 | Header controls and Home cards as registries | R-05, R-10; ADR-F051-01 |
| DEC-F051-05 | One command bar: F-010's palette grown, renamed "Search and create" | R-07 |
| DEC-F051-06 | Group collapse kept for the session in `srih.navGroups` | R-08 |
| DEC-F051-07 | Tiles tied to navigation items and registered feature pages | R-09 |
| DEC-F051-08 | Drawer key facts = header highlights | R-12 |
| DEC-F051-09 | `isClosed` comes from the owning feature (cancelled commitments) | R-12 |
| DEC-F051-10 | `feedPreviewText` is the one preview and notification text builder | R-13 |
| DEC-F051-11 | "A visible change" = the listed changes V1 to V9, checked by the coordinator | R-16 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
