# Ring-fencing and residency assessment (D14): One-click Briefing Pack (F-030)

**Ready for review (G3). Drafted by the agent; the compliance owner and the security lead confirm (§4).**

## 1. New surfaces where a record can be seen

| Surface id | What | Rule |
|---|---|---|
| `briefing-page` | the pack page, its lines, citations, Source preview, Evidence review counts, notices and Preview | every record read as the user (F-006); counts after filtering; hidden subject = 404 |
| `briefing-export` | Word and PDF files | Reviewed only; every source re-read; export right per record drawn on |
| `briefing-meetings` | the meetings list (behind F-018's switch) | own calendar, opt-in |
| AI lines | summary and insights | every citation re-checked as the user; N1 log rule |
| AI Suggestion log rows | references | target scope and level copied; N1 rule keeps every referenced source no more restricted |

All three surfaces join F-006's ring-fencing pack, and the three doors join F-043's Retail-side probe (CR-F030-08, FR-017).

## 2. Ring-fencing checks

| Check | How | Test |
|---|---|---|
| No Network record reaches a Retail-only user through a pack | reads as the user; candidates and the re-check | T-FENCE-01, T-FENCE-05 |
| No canary outside its scope or clearance in a pack, seal or file | sweep | T-FENCE-02 |
| No opinion or hidden free-text value in any pack or file | sweep; status point only for profile holders | T-FENCE-03, T-GEN-06 |
| No restricted id in a log row readable at a lower level or scope | `isNoMoreRestricted` | T-AI-05 |
| Access lost mid-pack is applied at review and export | re-read as the user | T-REV-02 |
| A file's marking is the highest level drawn on; an unknown level counts as restricted (P7) | `markingOf` with the restricted value | T-EXP-02 |

## 3. Residency

| Component | Location | In Australia? |
|---|---|---|
| Pack page (browser) | the user's device; served from the workstation now, the UST Azure Australian region when F-011 hosts it | Yes |
| BFF briefing module, seal, Word and PDF writers | as `services/bff` | Yes |
| CON-11 and the assistant mock | as F-019; loopback 3447 | Yes |
| SYS-009 (sandbox and live) | **not recorded** (F-019 OI-02) | Unknown: sandbox refused until recorded Australia (NFR-003) |
| Records, AI Suggestion log (Dataverse) | client environment, Australian region (F-005) | Yes |
| Calendar (SYS-021, after the switch) | Microsoft 365, the client's tenant region (F-017) | As F-017 records |
| Downloaded file | the user's device | Outside the hub's control (R-30-02) |
| Generator and build-time content writer | workstation; WVR-002 | Synthetic only |

## 4. For the compliance owner and security lead

1. Confirm the N1 reading of "no more restricted" (research R-07, DEC-F030-09).
2. Confirm that ids of allowed records may be sent to SYS-009 (CR-F030-01, ADR-F030-02).
3. Decide G02-A and G02-B (`review/G02-plan-conflicts.md`).
4. Confirm that a downloaded file at Ministerial – restricted is acceptable with marking only (no Microsoft 365 label, as F-027 OI-F027-02).

## Sources used

See `plan.md` "Sources used".
