# Ring-fencing and residency assessment (D14) — F-021

**Ready for review.** Drafted by the agent; the compliance owner and the security lead decide. The spec's governance
flag "adds a surface where a record can be seen" is **Yes**. Confirmation of this assessment is **OI-F021-04**. The
interim default is the one F-051 and F-023 used: build and test against this assessment, and record that it is not yet
confirmed. The owners are the compliance owner and the security lead, before G7 at the latest (**Proposal**). It is not
recorded as confirmed here.

## Surfaces added

The surfaces are listed as `COMMITMENT_SURFACES` in `tests/security/ring-fencing-surfaces.ts`, with `builtBy: "F-021"`
(CR-F021-02 D). Each read door is in the access probe's `RECORD_DOORS` (CR-F021-02 E).

| Surface id | Door or place | Rule applied | Test |
|---|---|---|---|
| `commitment-list` | `listCommitments` (rows, `total`, `groupTotals`, pinned groups, filters) | F-006 read as the user, with role `view`, scope and clearance; at most 1,000 read; every number counted over returned rows only; a filter value naming a hidden id gives an empty page | TS-03, TS-04, TS-19 |
| `commitment-search` | `listCommitments?q=` | titles of commitments already read as the user; keyword never logged | TS-04, TS-19 |
| `commitment-role-filter` | `listCommitments?role=`, `getCommitmentBoard?role=` | links read as the user, only for visible commitments; a cut read gives `complete: false` | TS-20 |
| `commitment-board` | `getCommitmentBoard` (4 columns, ≤ 25 rows each, column `total`) | as `commitment-list`; "Show all <n>" uses the visible total | TS-04, TS-21 |
| `commitment-page` | `getCommitment` (header facts, details, people, consulted, informed, source, history, counts) | 404 one body; each list filtered to what the viewer may open; `madeTo` "Hidden" names nobody; `description`, `closureNote` and history notes masked outside clearance (`maskedFields`); restricted read logged, fail closed | TS-04, TS-23, TS-26, TS-27 |
| `commitment-removed-list` | `listRemovedCommitments` | only removal kinds the caller may restore, in scope; anyone else gets an empty page | TS-13 |
| `commitment-write-requests` | every write door's person, source, owner, consulted and informed ids | read as the user first; hidden = unknown with one body (`record_not_found`, `source_not_openable`, `name_not_allowed`, `owner_cannot_own`) | TS-07, TS-09, TS-10, TS-24 |
| `commitment-link-ends` | `endCommitmentPersonLink` | `edit` on the commitment; the link must be on that commitment, else the one 404 | TS-24 |
| `commitment-home` | `getMyCommitmentsSummary` (hero count, "Due soon" card, tile) | over the user's own open commitments that they may open; no view right gives `mayOpenList: false` and zeros, so nothing is drawn | TS-29 |
| `person-and-organisation-commitments` | F-014 pages' commitments list, the Commitments tab and "Next steps" (CR-F021-03, CR-F021-09) | the unchanged F-014 rule (read as the user); `dueState` added from the shared rule; removed commitments left out | TS-25 |
| `commitment-timeline-entries` | the `commitment` entry kind on person and organisation timelines | F-016 kind contract: read only through F-006 as the user; cancelled and removed commitments are not entries | TS-25 |
| `commitment-follow-up` | "Add commitment" place and "New commitment" quick action | shown only when the user may create a commitment; the hand-over holds only people the user may open | TS-07 |
| `commitment-reminder-answer` | background service reminder reader and `commitment-reminders-check` job (CR-F021-06) | recipients only users who may open the commitment; ids only; kind, days, title and due date only for `general` commitments (above general: reference and link only); returned by no backend-for-frontend door; records counts only; built only under DEC-F021-01 | TS-16, TS-18 |
| `commitment-reminder-schedule` | `commitment.reminders` setting through F-006's setting-change door | configuration; hub administrator only for change | TS-17 |

No new surface bypasses F-006. No user-facing count uses a store aggregate or a service identity (P6, P7). The one
service-identity use (the reminder read) is not user-facing. It needs DEC-F021-01 and returns nothing to users.

## Fail closed

- **Missing or unreadable sensitivity:** F-006 treats the record as most restrictive (P7). Unchanged.
- **Reminder schedule unreadable or missing:** no reminder is due, a support alert is raised, and nothing is guessed (FR-016).
- **Named user's access cannot be read:** `accessOfNamedUser` fails closed, so the user is not a recipient and not a valid owner, consulted or informed name.
- **Access log cannot be written** for a restricted read: 503 `log_unavailable`, and nothing is shown.
- **No table class for `commitment-history`:** F-006 grants nothing (CR-F021-02 B adds the class).

## Residency

| Component | Where | In Australia? |
|---|---|---|
| Commitment screens | browser, loopback; hosted by F-011 | Yes (local) |
| Commitment doors | backend-for-frontend, loopback; hosted by F-011 | Yes (local) |
| `packages/commitment-rules` | runs inside the backend and the background service | Yes (local) |
| Background service reminder reader and job | background service, loopback; hosted by F-011 | Yes (local) |
| CON-08, records mock, `commitment-history` table | loopback; Dataverse per catalogue (SYS-006, Australia geography) | Yes |
| Pack, answer key, CI | F-001 pipeline | As approved |

No new region, service or model. Teams (SYS-003) and Outlook mail (SYS-002) are not used by F-021.

## Sources used

As `plan.md` "Sources used".
