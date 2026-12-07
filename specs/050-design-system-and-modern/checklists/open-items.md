# Open items and decisions (F-050, plan stage)

Each item is undecided by a person unless it says so. Each has an owner and the gate by which it is decided; none is
marked as satisfied. Defaults are applied as written and marked **(assumed - pending review)**.

## Open items

| Id | Question | Options | Recommendation (applied) | Owner | Decide by |
|---|---|---|---|---|---|
| OI-F050-01 | P-01: primary button case | (a) capitals (D-01, as built); (b) sentence case | (a) until the product owner chooses; (b) is a later CR to the token contract const | Product owner | Before G5 (no rework if (a)) |
| OI-F050-02 | P-02: typeface | (a) system font stack (D-02, as built); (b) self-hosted open-licence typeface with licence recorded | (a); (b) needs an ADR and the FE-33 budget check | Product owner | Before G5 |
| OI-F050-03 | Trust strip (d) wording for a directory-synced person | (a) "Not checked by a person" (truthful, most restrictive); (b) "Entered by a person" (not true); (c) new words, for example "Kept up to date from the directory" | (a) **(assumed - pending review)** (DEC-F050-06) | Product owner | G3 |
| OI-F050-04 | Carrier of the profile card's **Email** quick action | (a) absent until a named feature carries it (as built); (b) name the carrier now | (a); whichever feature carries it may only open a draft for review and send nothing | Product owner | Before that feature's G2 |
| OI-F050-05 | D14 confirmation that the preview card adds no new access path | Confirm / reject | Confirm (a narrower view of an existing door, same decision and log) | Compliance owner and security lead | G3 (in the G3 approval record) |
| OI-F050-06 | REG-004 (sentiment pattern: profiling?) | Decide now / at the first feature that shows sentiment | At F-016 or F-035 G3 (F-050 shows it only with synthetic data on the style guide) | Compliance owner | F-016 / F-035 G3 |
| OI-F050-07 | P-03 palette sizes | 8 categorical + 5 sequential (as built) / other | As built | Product owner, design lead | G3 |
| OI-F050-08 | New glossary terms (common theme, family, token tiers, primitive, trust strip, themed screen) | Approve / change | Approve as defined in the spec's Terms paragraph | Glossary owner | G4 |

## Plan decisions (agent proposals, recorded for the approver)

| Id | Decision | Where |
|---|---|---|
| DEC-F050-01 | Smallest interactive target 32 × 32 CSS px in both densities; rows 48 / 36 px; controls 40 / 32 px | research R-07; tokens |
| DEC-F050-02 | Person status colours until F-025: Active `good`, Moved `cooling`, Left `steady` (F-014's mapping, one definition in `status-tones.ts`) | research R-14 |
| DEC-F050-03 | The header band's fixed fields are not repeated in the highlight row; the row holds at most four facts not already in the band | research R-14; UI-21 |
| DEC-F050-04 | Build-state choice exists only on the style guide, in page memory; no other screen reads it | research R-12 |
| DEC-F050-05 | A board move on the style guide changes only the sample and says so | UI-53 |
| DEC-F050-06 | `not-checked` state for unverified records and directory-synced people (see OI-F050-03) | data-model §3.3 |
| DEC-F050-07 | Add-chip control: absent on real screens (no merged door); shown on the style guide in two labelled states | research R-14 |
| DEC-F050-08 | F-014's Roles seen panel is the content of the "Roles seen" tab, not shown twice | UI-27 |
| DEC-F050-09 | `trustStrip` is a top-level, backend-only profile block, not under `shell` | CR-F050-01 part C |
| DEC-F050-10 | Preview card asks after a 400 ms pointer rest or on focus, once per opening | ADR-F050-03 |

## Checklist status

`checklists/requirements.md` (spec stage) is complete. The plan-stage checklist is produced by `/speckit.checklist`;
anything it leaves unticked is added here with options and a recommendation.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `governance/approvals/050-design-system-and-modern/G2.yaml` | 2026-12-06 | `76794055d0fa` |
| `specs/050-design-system-and-modern/reviews/spec-review.md` | Pass 2 | `1405fee7cb44` |
