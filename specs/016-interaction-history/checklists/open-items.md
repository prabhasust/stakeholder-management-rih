# Open items — F-016 plan stage

Each item has options, a recommendation, an owner and the gate by which it is decided. None is marked satisfied.

| ID | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| OI-F016-01 | Can Dataverse row security also keep drafts owner-only, beyond F-006's decision and query filter? | (a) yes, configure it; (b) no, F-006 stays the only enforcement (as for every business rule today) | Check in sandbox; (b) is acceptable because every read goes through F-006 | architect, security lead | before G5 |
| OI-F016-02 | Dataverse forms of CR-F016-01 part C (`any()` on links, `contains`, range, keyset, two-field order) and the 60-write `$batch` | (a) confirmed; (b) not supported → that option refused outside simulated mode and the person timeline answers 503 there (the F-014 one-fallback pattern) | Confirm in sandbox; fallback (b) until then | architect (F-005 owner) | before G5 |
| OI-F016-03 | A-05 / G2 condition 4: verbatim comparison with the approved F-013 Story 5 and FR-029 (SHA-256 `169a5981ac32`), not in any git ref of this checkout | (a) the product owner compares using the approved copy; (b) accept the plan's partial comparison (research R-16) | (a) | product owner | G3 |
| OI-F016-04 | Q6 "Owned stakeholders": the G2 record asks the product owner to confirm or change option A before the plan gate | (a) A as applied (CR-F016-02 C); (b) B, only interactions they own | Confirm (a) | product owner | **G3** |
| OI-F016-05 | Proposed glossary terms (interaction, link, draft, confirmed, timeline, timeline entry, entry kind, timeline building block, access probe, canary sweep, one start command, archive, soft delete, removal) | add / reword | Add as defined in the spec's Terms | glossary owner | G7 batch |
| OI-F016-06 | E09 check that pack 2.8.0's new text is within WVR-002, logged and screened | — | Run at G3 review | reviewer | G3 |
| OI-F016-07 | Spec wording fixes asked by the G2 record: (1) "a person decided" → "the coordinator agent decided under DLG-001"; (2) Story 11 before Story 10 and SC-013 before SC-012; (3) Story 3 sc. 10 to point to Story 11 | edit now (G2 goes stale) / at next spec edit | **Not edited at this stage**: G2 says "the next time spec.md is edited", and the plan needs no spec change; apply at the next edit | product owner | next spec edit |
| OI-F016-08 | Graph permission register: add F-016's uses of `Mail.Read`, `Calendars.Read`, `Files.ReadWrite.All` (`reason`, `requirement_ids`) | — | Record the use (human-owned file). Note (G3 item 7, no scope change here): a read-only Files scope would fit F-016's use, because F-016 only lists and reads document headers and never writes a file | security lead | before G5 |
| OI-F016-09 | REG rows: REG-001, REG-002 (SYS-002/021 residency placeholder), REG-003, REG-004 (is a person's timeline profiling?), REG-007 | applies / does not | Compliance owner decides; agent view in `privacy-assessment.md` | compliance owner | before G5 |
| OI-F016-10 | Post-filter timing residual (T-21) | accept bounded; pad | Accept bounded (≤ 3 extra store pages) | security lead | before G5 |
| OI-F016-11 | Engager "updates own and shared" (FR-014): "shared" is not defined in FS 2.2 or F-006 | (a) own only, as F-006 grants today (most restrictive, applied: DEC-F016-07); (b) define "shared" by a later CR | (a) now | product owner | G3 |
