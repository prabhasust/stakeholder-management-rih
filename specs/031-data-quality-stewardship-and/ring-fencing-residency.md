# Ring-fencing and residency assessment (D14) — F-031 Data quality, stewardship and weekly digest

**Ready for review.** Drafted by the agent; the compliance owner decides (OI-F031-04), the security lead is consulted.

## Surfaces where a record can be seen (CR-F031-09 `DATA_QUALITY_SURFACES`)

| Surface id | What it shows | Rule | Test |
|---|---|---|---|
| `data-quality-page` | five lists, counts, four measures | `edit` `any` holders only; every table read as the user; per-row `view`; numbers over returned rows; hub administrator nothing (Q2 interim, G2 option C) | TS-03, TS-04, TS-14, TS-18 |
| `record-flags` | steward, review date, stale reasons, actions on a record page | anyone who may open the record; flag per viewer | TS-05, TS-16 |
| `steward-candidates` | names of eligible hub users | callers allowed to assign; names from internal people read as the caller | TS-07 |
| `profile-digest-choice` | the user's own channel and day | owner-only row (RS-21) | TS-33 |
| `digest-page` | stakeholders, interactions, reviews | built as the user; per-row `view`; restricted reads logged | TS-23, TS-25, TS-26 |
| `digest-notice` | fixed words and link | no record content at all | TS-32 |

No search, export, report or AI source is added. The word "scope" is never shown (FS 9.6).

## FS-ACC-03 (ring fence) and FS-ACC-04 (sensitivity)

- Network users see no Retail-facing record on any surface, and the reverse; the Retail-side probe gets nothing through
  any surface (TS-36). Counts and measures add 0 for records outside the viewer's scope (TS-04, TS-18).
- Users without the clearance do not see restricted cases (`DQ-DIGEST-RESTRICTED`, `DQ-STALE-HIDDEN-CONTACT`) and the
  stale flag does not reveal them (TS-16, TS-25).
- The no-user read (option B) touches no business record, so no ring-fenced data is read without a user.

## Residency

| Component | Data classes | Region | In Australia? |
|---|---|---|---|
| Screens | general, general-personal, sensitive, restricted (shown only to the allowed user) | browser; hosted F-011 | Yes (local) |
| Doors, digest builder, sync | as above | backend; hosted F-011 in Australia | Yes (local) |
| Notice job, outbox | general, general-personal | background service; hosted F-011 | Yes (local) |
| CON-08 / Dataverse | as above | per catalogue (Australia) | Yes |
| CON-01 / Entra ID | general-personal | per catalogue (residency placeholder REG-002) | To confirm (compliance owner, existing) |

## Decisions for the compliance owner

OI-F031-04: confirm that the five surfaces and the notice reveal nothing under FS-ACC-03 and FS-ACC-04, and that the
no-user read (if option B) is acceptable as a non-business read.

## Sources used

As `plan.md` "Sources used".
