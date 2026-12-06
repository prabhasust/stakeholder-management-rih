# Privacy and automated-decision assessment (D12): F-050 — draft for the compliance owner

**Status**: Draft. The compliance owner decides; this draft does not decide whether an obligation applies.

| # | Question | Finding | Source |
|---|---|---|---|
| PA-01 | Does F-050 collect new personal information? | No. No table, field or door is added. The density mark holds `compact` only | Spec "Key Entities"; data-model §4 |
| PA-02 | New views of personal information? | Yes: the hover preview card (person summary: name, position title, organisation, status, primary owner) and the quick-view drawer. Both show only what the user may already open on the record's page, through the same access decision | FR-016, FR-034; ADR-F050-03 |
| PA-03 | Does anything score, rank or profile a person? | No. Count tiles show counts and day counts only; no score, grade, rating or probability (FR-057, FR-063). The feed pattern can show sentiment only as the FS 5.4 icon and word, "Hidden" when masked, and only on later features' screens | FR-038, FR-057, FR-063 |
| PA-04 | Opinion about a named person in previews or notifications? | No (FR-041, FE-22, NFR-PRV-04) | TS-16 |
| PA-05 | Photos or images of people? | No; initials only (D-03, FR-014) | TS-08 |
| PA-06 | Automated decisions? | None. The trust strip states facts; AI-suggested values stay labelled until a person confirms (baseline decision 1) | FR-017, FR-018 |
| PA-07 | Test data | Synthetic only; new invented names under WVR-002, screened (baseline decisions 4 and 5) | FR-050; TS-12 |

**REG rows for the compliance owner**: REG-001 (the preview card and drawer are new surfaces; added to the
ring-fencing test pack), REG-003 (person summary in the card), REG-004 (To confirm: whether the sentiment pattern, used
only by later features, is profiling). **Proposal**: REG-004 is decided at the G3 of the first feature that shows
sentiment (F-016 or F-035), because F-050 shows it only on the style guide with synthetic data.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/nfr-spec.md` | v1.5 (NFR-PRV-04) | `aa7beebf95af` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
