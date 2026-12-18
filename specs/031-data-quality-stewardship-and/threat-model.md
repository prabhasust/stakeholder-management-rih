# Threat model (D04) — F-031 Data quality, stewardship and weekly digest

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). STRIDE per element and boundary;
LINDDUN for each new data flow. Every control names its test (pass and fail criteria in `test-strategy.md`). No threat is
marked closed by this document.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Data quality page, record section, steward dialog (`apps/web/src/features/data-quality/*`, `shared/data-quality/*`) | browser ↔ backend (B1) |
| E2 Data quality doors and `services/bff/src/data-quality/*` | B1; backend ↔ CON-08 as the signed-in user (B2) |
| E3 Digest page, profile card, digest and choice doors, `services/bff/src/digest/*` | B1, B2 |
| E4 Notice job `weekly-digest-notices`, no-user settings reader, hub-group reader, notice outbox (background service) | background ↔ CON-08 as the no-user identity (B3, **new**, CR-F031-01 option B); background ↔ CON-01 as the service (B4, existing) |
| E5 Internal-people sync status write (backend, after the pick-up) | backend ↔ CON-08 as the directory-sync identity (B5, existing, widened by one column) |
| E6 New fields, `srih_digestchoice`, mock rules RS-21 (reused), RS-45 (new), RS-18 (widened) | store |
| E7 Pack, seeds, answer key | build time only |

## STRIDE

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| T-01 | E2 | **Information disclosure**: a list count or measure includes a record the viewer may not open | Every table read as the user through F-006; a second `view` check per row; every number counted over returned rows | TS-04, TS-14, TS-18. Pass: every count equals the answer key and Retail-only cases add 0 for Network users |
| T-02 | E2 | **Disclosure by stale flag**: a flag changes because of an interaction the viewer cannot open | Last contact worked out per viewer over interactions read as the viewer (F-014 rule) | TS-16 |
| T-03 | E2 | **Disclosure to the hub administrator**: names or counts of stewardless records (F-006 FR-006) | Every data quality door asks `edit` `any` first; 403 with the one body before any store read | TS-03. Pass: no name or number in any reply to the administrator |
| T-04 | E2 | **Disclosure through the steward check**: naming a user tells the caller, or the named user, about the record or that user's access | One 400 body for left, no role, cannot open and unknown; the named user is told nothing; candidates listed only to callers allowed to assign | TS-07 |
| T-05 | E2 | **Elevation**: an engager or relationship owner assigns a steward or recertifies | `edit` `any` for assign; `approve` `recertify` + `edit` for recertify (CR-F031-03); decided on every request | TS-07, TS-10, TS-38 |
| T-06 | E2 | **Tampering**: recertify or assign on an archived record or an internal person | Domain refusals before the write; F-006 `directory_owned` | TS-10, TS-13 |
| T-07 | E2 | **Tampering by race**: two recertifications both recorded | `If-Match` on the version; store 412 | TS-11 |
| T-08 | E2, E3 | **Repudiation**: a restricted read or a change with no entry | F-006 read and change sequences log before the reply; fail closed `log_unavailable`; the store's change history keeps who and when | TS-06, TS-09, TS-25 |
| T-09 | E2, E3 | **Kept reply leak**: a repeated `Idempotency-Key` returns a kept reply after the user lost access | Decide first, then replay (P7, F-006 `createIdempotentReplies`) | TS-11 |
| T-10 | E3 | **Disclosure in the digest**: an item, count or hidden-field value from a record the user may not open, another user's draft, or a commitment | Built as the user; per-row `view`; hidden fields never read (fields listed explicitly); commitments not read at all | TS-23, TS-25 |
| T-11 | E3 | **Disclosure of what changed**: the digest reveals a field name or value from the `security` change history | The history is never read; items carry record, date and kind only (schema has no value field) | TS-24 |
| T-12 | E3 | **Tampering**: a user changes another user's digest choice | No user id in the request; RS-21 owner rule; the row's `user` set from the token | TS-33 |
| T-13 | E4 | **Disclosure in the notice**: record names, counts or values reach Teams or mail (SYS-003 may receive `general` only) | Fixed text and link only; `NoticeRequest` schema has no other field; the job reads no business record | TS-32, TS-27 |
| T-14 | E4 | **Disclosure outside the organisation**: a notice to an outside address | Recipient is the directory object id of a hub-group member; `RecipientGuard` (fails closed); F-032 resolves within the directory | TS-32 |
| T-15 | E4, E6 | **Elevation of the no-user identity**: it reads a business record or writes | RS-45 refuses every other table, column, method and every write; a user token is refused the persona; the real role is a person's (OI-F031-02) | TS-41, TS-27 |
| T-16 | E4 | **Spoofing**: a user token presents the no-user call context | Call context built only in the background composition root from the catalogue listing; never accepted from a request | TS-41 |
| T-17 | E4 | **Denial of service**: a fault in one user's notice stops the rest, or a re-run floods users | Per-item handling, retry, hold aside; itemRef idempotency per user per week | TS-30, TS-31 |
| T-23 | E2, E3 | **Denial of service and cost amplification at the doors**: a caller loops list, summary or digest reads, asks for huge pages, or forces many store calls per request, so the store throttles other users and run cost rises | Page size capped (`limit` maximum and default declared on every list door, 400 above it); candidates at most 200 (DEC-F031-17); summary and digest built from capped reads with the R-12 store-call budget; F-006 rate limit gives 429 with `Retry-After`; no unbounded loop over records | TS-43, TS-04. Pass: a request above the page cap gets 400; the loads and store-call counts stay within the TS-43 budgets (3 s p95 of 20 loads; R-12 calls); a burst above the limit gets 429 with `Retry-After` and no hub data (page-cap and burst results added 2026-12-15, TS-43). Fail: any reply above the cap, or a budget exceeded |
| T-18 | E4 | **Wrong mapping**: the environment profile's copy decides recipients | The job reads only the setting row; a test changes the profile alone and sees no change | TS-27 |
| T-19 | E5 | **Elevation of the directory-sync identity** beyond `personStatus` on internal people | RS-18 widened by exactly one column on `personType = internal`; IPS-03 rules kept | TS-13 |
| T-20 | E5 | **Tampering by a user**: a user sets Moved, Left or Active | `directory_owned` refuses every user write to an internal person | TS-13 |
| T-21 | E1, E3 | **Disclosure on screen**: colour-only flags hide meaning; a hidden name leaks into an accessible label | Words always; labels from the same returned data | TS-42 |
| T-22 | E7 | **Real data in the pack** | Invented names only, screened (SYN-GEN-04), WVR-002 log | TS-40 |

## LINDDUN (new data flows)

| ID | Flow | Threat | Control | Test |
|---|---|---|---|---|
| P-01 | Stale flags and Moved/Left on people | **Identifiability / non-compliance**: labels about a person's contact or work state | Worked out from records, never stored as opinion; words only; no score; D12 drafted; REG-003, REG-004 for the compliance owner | TS-15, TS-17 |
| P-02 | Digest names stakeholders and staff | **Disclosure of information**: beyond the user's access | Built as the user at open time; nothing stored | TS-23, TS-25 |
| P-03 | Job reads hub-group membership and choices | **Linkability**: a run log ties users to days and channels | Run result counts only; no recipient in logs or alerts (F-012 safe log) | TS-31 |
| P-04 | Digest choice | **Unawareness**: user does not know what is sent | Card states channel, day and time; notice text is fixed and holds no record | TS-35, TS-32 |
| P-05 | Internal person status from the directory | **Non-repudiation / unawareness** for staff | Written only by the listed sync; history keeps when; staff status shown only as Moved or Left | TS-12, TS-13 |

## Residual risks for the security lead

- The no-user read (CR-F031-01 option B) and RS-18's widening are proved only in the mock until a person checks the real
  store roles (OI-F031-02, OI-F014-04).
- A mover split across two pick-ups is not marked (OI-F031-06).
- `modifiedOn` on Dataverse is **Inferred** (OI-F031-05).

## Sources used

As `plan.md` "Sources used".
