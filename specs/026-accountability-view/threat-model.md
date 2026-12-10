# Threat model (D04) — F-026 Accountability view

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). The draft uses STRIDE per element
and trust boundary, and LINDDUN for the one new data flow (three tables joined on one screen). Every control names its
test; pass and fail criteria are in short here and in full in `test-strategy.md`. No threat is marked as closed by this
document.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Accountability screens (`apps/web/src/features/accountability/*`: list, board, board's table, filters) | browser ↔ backend (B1) |
| E2 Read doors (`listAccountabilityItems`, `getAccountabilityBoard`, `listAccountabilityOwners`) and `services/bff/src/accountability/*` | B1; backend ↔ CON-08 as the signed-in user (B2) |
| E3 Paths under `/api/v1/accountability` for any method other than GET (no door) | B1 |
| E4 Shared part change: `PinnedGroups` `showCount` (CR-F026-01) | browser only |
| E5 Pack, seeds and accountability answer key | build time only |

No new boundary. No service identity: every read is as the user (P6). No new store operation or mock rule.

## STRIDE

| ID | Element | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|
| T-01 | E2 | **Information disclosure**: a hidden item is counted in the list `total`, a column `total`, or shows as a row or card | F-006 read sequence as the user on every table read; a second `view` check per row (as F-021's `matchingCommitments`); every number is a count of returned rows | TS-04, TS-06, TS-09. Pass: every number equals the answer key, and `ACV-CANARY`, `ACV-RESTRICTED`, `ACV-HIDDEN-ONLY` add 0 for a tester who may not open them. Fail: any number differs |
| T-02 | E2 | **Disclosure through a filter value**: a hidden person, organisation, owner or role is named in `appliedFilters`, offered as an owner choice, or answers differently from an unknown id | Stakeholder read as the user; hidden = unknown, both dropped and counted only in `droppedFilters`; owner choices only from visible items; names only for applied filters | TS-08. Pass: identical status and body (except nothing) for hidden and unknown ids; no hidden name in any reply. Fail: any difference |
| T-03 | E2 | **Disclosure of an owner**: the owner of a hidden item is shown as that item's owner (Story 4 sc. 1) | Owner groups and choices built from visible items only | TS-04, TS-08. Pass: `retailOwner` absent for Network testers unless the answer key lists a visible item they own. Fail: present |
| T-04 | E2 | **Disclosure via the role filter**: a hidden link makes an item match a role | `withRole` reads links as the user (F-023, reused) | TS-07. Pass: role results equal the answer key. Fail: an item matched only by a hidden link |
| T-05 | E2 | **Disclosure via the organisation roll-up**: a hidden person or unit brings in items | F-014 `rollUpOf` reads people and units as the user; items then read as the user | TS-07, TS-04. Pass: organisation views equal the answer key. Fail: any extra item |
| T-06 | E2 | **Disclosure of removed items** (soft-deleted, archived) | Store read leaves out archived rows; a commitment with `removal` is dropped | TS-04. Pass: `ACV-SOFTDEL`, `ACV-ARCHIVED` absent everywhere. Fail: present |
| T-07 | E2 | **Repudiation**: a restricted item is read through the view with no log entry | F-006 read sequence writes the access-log entry and fails closed (`log_unavailable`) | TS-12. Pass: entries equal `logged`; a log failure gives 503 and no rows. Fail: rows shown without an entry |
| T-08 | E3 | **Tampering / elevation**: a move or change is sent to a path of this feature | No write operation; the router claims GET only; other methods 404 with no store call | TS-10. Pass: 404 and an identical store snapshot. Fail: any other status or any change |
| T-09 | E1 | **Tampering**: a card is dragged or a status changed on the board | `Board` without `canDrag`, `onDropCard`, `cardControls`; no editable field | TS-18, TS-22. Pass: no drag handle or "Move to…" menu; nothing changes. Fail: a move is offered |
| T-10 | E2 | **Elevation**: a role without business `view` (hub administrator, compliance reviewer, UST support administrator) reads the view | F-006 role step `view` on the business class; navigation hides the item | TS-11. Pass: 403 `not_allowed` on every door; no item in the navigation. Fail: any 200 |
| T-11 | E2 | **Denial of service**: a request reads without bound (many filters, organisation with many people) | 1,000 rows per table; roll-up at most 300 people (F-014); 100 ids a call; `pageSize` ≤ 100; column ≤ 25; rate limit (F-004) | TS-24, TS-09. Pass: store calls within data-model §8; replies within their `maxItems`. Fail: over budget |
| T-12 | E2 | **Spoofing**: identity or roles taken from a parameter | Identity and roles only from the validated token (BE-08, BE-09); no parameter names the caller | TS-01 (no such parameter), TS-11. Pass: none. Fail: any |
| T-13 | E2 | **Disclosure by a kept reply** | No idempotent or cached reply: every request is decided and read again (P7) | TS-08 (the same request repeated after the tester's access settings change). Pass: the second reply follows the new access. Fail: the old reply |
| T-14 | E4 | **Disclosure**: the shared part shows a per-owner count | `showCount={false}` in every F-026 use | TS-14, TS-23. Pass: no digit in owner or pinned headings. Fail: any digit |
| T-15 | E5 | **Real data in the pack**; the answer key loaded into a mock | Cast people only; simulation domains; safety checks; key never in a seed | TS-16, TS-17. Pass: all checks pass; key absent from seeds. Fail: any |
| T-16 | E2 | **Tampering / elevation through the cursor**: a cursor replayed by another user, edited, or used with a different query, to read another page or user's position | The cursor is bound to the signed-in user and to the exact query (as F-013, R-09); it is opaque and checked before any store read; one that fails the check, or that is used after a restart, is 400 naming `cursor` | TS-25. Pass: another user's cursor, an edited cursor and a cursor with a changed filter are each 400 naming `cursor`, with no store call and no row. Fail: any 200 or any row |
| T-17 | E2 | **Denial of service / tampering through parameters**: an unknown, repeated or oversized query parameter | Only the declared parameters are accepted; an unknown parameter, a parameter given twice, or a value over its limit (uuid format, enum, `pageSize` ≤ 100, cursor length) is 400 naming it, before any store read | TS-25, TS-01. Pass: each is 400 naming the parameter, no store call. Fail: ignored, a 200, a 500, or a store call |
| T-18 | E5 | **Mock confusion** (E03 check 10): a mock stands in for a real service, or a mock token is accepted by a real service | F-026 adds no mock and no mock rule. Mock tokens work only on mocks. The records mock is never deployed to a client environment | TS-21, TS-16. Pass: no new mock file or rule in the diff; a mock token on a real door is 401. Fail: any new mock, or a mock token accepted outside simulated mode |

## Privacy threats (LINDDUN) for the new data flow

Flow: issues, commitments and risks, with their owners and links, read as the user and shown together, grouped by owner.

| ID | Category | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|
| P-01 | **Identifiability / Linkability** | Grouping three types by owner links each hub user to all their visible work on one screen | Shown only to users who may already open each item in its own register (FR-010); no new field; the compliance owner decides REG-003 applicability (OI-F026-02) | TS-04. Pass: no item beyond the registers' own. Fail: any |
| P-02 | **Unawareness / profiling (REG-004)** | A per-owner count, rank or order by workload turns the view into a measure of a person (Q3) | No number in owner headings or pinned sub-headings; owners ordered by name only; no per-owner total in any reply | TS-06, TS-14, TS-23. Pass: no per-owner number anywhere; owner order by name. Fail: any |
| P-03 | **Detectability** | A dropped filter or an empty state tells the user that a hidden person or item exists | One reply for hidden and unknown; the dropped line names nothing; one empty state for nothing-exists and nothing-visible (FR-015) | TS-08, TS-14. Pass: identical replies. Fail: any difference |
| P-04 | **Disclosure** of sensitive fields | Descriptions, state of play, closure notes or reasons shown in the view | Not read (data-model §1) | TS-01 (row schema has none), TS-06. Pass: no such field. Fail: any |
| P-05 | **Non-compliance** | A restricted read not recorded | T-07 control | TS-12 |
| P-06 | **Data minimisation** | The answer key or pack holds real people | Cast only; screening; decision 5 | TS-16 |

## Residual risks for the security lead

- The mock applies a copy of the access rules; proof that Dataverse enforces them comes from sandbox (NFR-INT-11; a
  person's run, `quickstart.md` §4).
- Outside simulated mode the organisation filter answers 503 until the store has F-014's hierarchy query (OI-F026-04).
- Reading up to 1,000 rows per table to work out order and totals logs every restricted row returned, even those not on
  the page shown (as F-021). This logs more, never less.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/021-commitments-and-obligations/plan.md` | merged F-021 | `887669e06860` |
| `services/bff/src/server.ts` | merged | `8f6e5de986fd` |
