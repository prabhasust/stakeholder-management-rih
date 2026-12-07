# Open items and plan decisions: F-051

**Needs input.** Each open item names its owner and the gate by which it is decided. None is marked as satisfied. Items changed by plan feedback 1 (7 Dec 2026) say so.

## Open items

| Id | Item | Options | Recommendation | Owner | Due |
|---|---|---|---|---|---|
| OI-F051-01 | **CLOSED.** Capitals (FS §9.2, §9.5, S1) against sentence case (FR-032) | — | Settled by the product owner on 7 Dec 2026 (plan feedback 1, section 7): sentence case. The capitals describe how the baseline mock-ups were drawn; the owner owns the baseline content and confirmed the theme target. Recorded in the plan as an owner decision; ADR-F051-02 keeps it one token to reverse. A baseline change note for FS §9.2, §9.5 and S1 is the baseline owner's courtesy, not a blocker | Product owner | Closed |
| OI-F051-02 | The receiving features take the moved-out stories (`review/moved-out.md`): F-021, F-022, F-023, F-035, F-016 and the feature the product owner names for record search | A: add to their briefs. B: a later design-system feature | A | Product owner (roadmap, `features.yml`) | Before each feature's specify |
| OI-F051-03 | **CLOSED.** Contracts not machine-parsed at plan time | — | Both schemas parse as JSON (plan review pass 1). The ajv compile and the per-kind bad cases are the first task of phase 1 (TS-01), a test that runs in the normal suite | Tech lead | Closed (checked at G4 by task 1) |
| OI-F051-04 | D14 confirmation for the Home counts and cards | Confirm / ask for changes | Plan default **confirmed**, interim (`ring-fencing-residency.md`) | Compliance owner | **G5** (moved from G3 by plan feedback 1) |
| OI-F051-05 | REG-004 (profiling) | Not engaged by F-051 / engaged | Plan default **not engaged**, interim; re-check at F-025 and F-035 | Compliance owner | **G5** (moved from G3) |
| OI-F051-06 | Pack version order (F-028 and others may also raise it) | Next free minor at build time | As stated (R-16) | Coordinator (DLG-001) | Implement |
| OI-F051-07 | Glossary: "Home card", "type strip", "design target" proposed (the family terms moved out) | Add / reject | Add | Glossary owner | G5 |
| OI-F051-08 | **MOVED** with the composer to F-035 and F-025 (BRU-14 on F-025's sentiment form) | — | — | Product owner | F-025 specify |
| OI-F051-09 | Sign-in mark letter when web settings are not loaded before sign-in (R-10) | Letter from the fixed `h1` name / from `appName` | Use `appName` when loaded, else "S" | Tech lead | G4 |
| OI-F051-10 | **New.** Outline icons as inline vector paths in the existing `Icon` component (A-10; R-05) | A: inline paths, no package. B: an icon package (ADR and G3 change request) | A | Tech lead | G3 |
| OI-F051-11 | **New.** The coordinator may drop the Home help line, which the design target does not draw (FR-042 reviewer note) | Keep one quiet line / drop it | Keep one quiet line (FS §9.4 S1 lists it) | Coordinator | Phase-1 review |

## Plan decisions (Proposed; approved with the plan at G3)

| Id | Decision | Where |
|---|---|---|
| DEC-F051-01 | The family stories moved out; F-051 is the theme feature | R-01; `review/moved-out.md` |
| DEC-F051-02 | Sentence case, type roles and theme colours as tokens; contract 2.1.0 | R-02 to R-04; ADR-F051-02; CR-F051-01 |
| DEC-F051-03 | Product mark drawn from tokens in the sidebar; same test id and accessible name as the old logo | R-10 |
| DEC-F051-04 | Header controls and Home cards as registries | R-11, R-14; ADR-F051-01 |
| DEC-F051-05 | The Ctrl-K palette is unchanged; the header search box and (under 768 px) an icon button open it | R-07 |
| DEC-F051-06 | Group collapse kept for the session in `srih.navGroups` | R-06 |
| DEC-F051-07 | Tiles tied to navigation items and registered feature pages | R-13 |
| DEC-F051-08 | `Page`, `Card` and `SectionTitle` in `shared/theme-components/`; F-050 primitives restyled by tokens, not forked | R-09 |
| DEC-F051-09 | Outline icons as inline paths (A-10) | R-05 |
| DEC-F051-10 | The SIMULATED DATA tag is restyled, never removed or hidden; contrast pair and presence test | R-08; T-51-10 |
| DEC-F051-11 | "Matches the target" is the coordinator's check of items S, H, C, B, K, T, F, with no pixel threshold | R-17 |
| DEC-F051-12 | One outcome rule for a Home card's read (refused draws nothing; unavailable shows a general message; trust from the reply) | R-14 |
| DEC-F051-13 | The route list is the "Screens" table, enforced by `scripts/list-routes.ts` | R-17 |
| DEC-F051-14 | **Closed** 7 Dec 2026 (tasks feedback 1, coordinator under DLG-001): capped page walk over the list door's read, as the user; cap is a setting (default 5,000 rows per kind); a message and a link to the list above it | R-15; ADR-F051-03 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
| `specs/051-design-system-families-for/review/plan-feedback-1.md` | Plan feedback 1 | `5f57798b88f6` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
