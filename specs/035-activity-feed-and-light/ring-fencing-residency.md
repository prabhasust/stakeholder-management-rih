# Ring-fencing and residency assessment (D14) — F-035

**Ready for review.** Drafted by the agent; the compliance owner and the security lead decide. Spec governance flag "adds
a surface where a record can be seen": Yes.

## Surfaces added (list `ACTIVITY_SURFACES` in `tests/security/ring-fencing-surfaces.ts`, `builtBy: "F-035"`, CR-F035-02 part C)

| Surface id | Door / place | Rule applied | Test |
|---|---|---|---|
| `activity-feed` | `listFeed` (feed page, every filter) | record set and every named record read as the user; no counts; 404 one body never needed (a list) | TS-03, TS-04, TS-05, TS-13 |
| `activity-record` | `listRecordActivity` ("Activity" tab, `/feed/for/…`) | record read as the user first (404 one body); related records read as the user | TS-03, TS-04, TS-06 |
| `activity-following` | `listFollowing` | follows (party-only) whose record the user may open now | TS-03, TS-10 |
| `activity-social` | `getRecordSocial` (action bar) | record read as the user first | TS-03, TS-04 |
| `activity-colleagues` | `listColleagues` (picker) | internal hub users only; never a stakeholder record | TS-03, TS-11 |
| `activity-mention` | `sendMention` reply and the colleague's notice | record read as the caller; each colleague's access checked (R-10); `notSent` without reason | TS-04, TS-11 |
| `activity-noted` | `markNoted`, `removeNotedMark`, "Noted by" | item's records read as the caller; party-only marks; noters who may still open the record only | TS-04, TS-12 |

No new surface bypasses F-006. No store aggregate or service identity is used for a user-facing view (P6, P7). The four
new tables are refused by F-013's generic doors (CR-F035-02 D).

## Fail closed

- Missing or unreadable sensitivity: F-006 treats it as most restrictive (P7), unchanged; an item's badge takes the
  higher level and unreadable → restricted.
- Missing hidden-field settings: no effect here; no surface depends on the column profile (A-05).
- A colleague whose directory membership cannot be read (`groupsOfNamedUser` undefined) may not open anything: "cannot be
  sent", and not listed in "Noted by".
- A field name not in `FIELD_WORDS` is not shown.

## Residency

| Component | Where | In Australia? |
|---|---|---|
| Activity screens | browser, loopback; hosted F-011 | Yes (local) |
| Activity doors | backend, loopback; hosted F-011 | Yes (local) |
| CON-08, records mock, four new tables | loopback; Dataverse per catalogue (SYS-006) | Yes |
| Pack, answer key, CI | F-001 pipeline | As approved |

No new region, service or model.

## For the compliance owner and security lead

Confirm that the surfaces above meet FS-ACC-03, FS-ACC-04 and FS-ACC-05 (OI-F035-06). Interim: the same default as
F-025's OI-F025-03; **not recorded as confirmed**.
