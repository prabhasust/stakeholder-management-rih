# Threat model (D04) — F-035

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). STRIDE per element and trust
boundary; LINDDUN per new data flow. Every control names its test; pass and fail criteria are in `test-strategy.md`.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Activity screens and parts (`apps/web/src/features/activity/*`, `apps/web/src/shared/feed/*`; record-page registrations by CR-F035-04) | browser ↔ backend (B1) |
| E2 Read doors (`listFeed`, `listRecordActivity`, `listFollowing`, `getRecordSocial`, `listColleagues`; `services/bff/src/activity/*`) | B1; backend ↔ CON-08 as the user (B2) |
| E3 Write doors (`followRecord`, `stopFollowing`, `sendMention`, `markNoted`, `removeNotedMark`) | B1, B2 |
| E4 Activity writers in other features' doors (CR-F035-03, `activity-writes.ts`) | B2 |
| E5 Party-only rule and rights (CR-F035-02) and mock RS-36, RS-37 (CR-F035-01; numbered RS-25, RS-26 in the plan) | B2 |
| E6 Pack, seeds and activity answer key | build time only |

## STRIDE

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| T-01 | E2 | **Information disclosure**: a record outside the user's scope or clearance appears as an item, name, count, placeholder or paging gap (FS-SOC-01) | every record and related record read as the user per request; items without both dropped; no counts returned; pages filled after filtering | TS-03, TS-04, TS-05, TS-13 |
| T-02 | E2 | **Disclosure** of an opinion field (name or value) or a sensitive field's text in an item, notice or "Noted by" (FS-SOC-05) | entries store field names only, opinion names removed at write and read; values never stored; words from `FIELD_WORDS`, which holds no opinion field | TS-07, TS-17, TS-32 |
| T-03 | E2, E5 | **Disclosure** of another user's noted marks, follows or mentions (Q5) | party-only rows in F-006 and the mock; `notedBy` only for the actor or author; generic doors refuse the tables | TS-08, TS-12 |
| T-04 | E3 | **Disclosure via existence oracle**: follow, mention or mark of a hidden record or item reveals that it exists | read as the user first; one 404 body for hidden and missing; nothing saved | TS-04, TS-10 |
| T-05 | E3 | **Disclosure to a colleague** who may not open the record (FS-SOC-03) | each colleague checked with `accessOfNamedUser` + `mayOpen` at send and again at read (FR-018); a leaver's disabled account gives no access | TS-11 |
| T-06 | E3 | **Disclosure by refusal reason**: the "cannot be sent" reply reveals another user's scope or clearance | `notSent` names the colleague with no reason (FR-016) | TS-11 |
| T-07 | E2, E1 | **Disclosure of drafts, capture items, AI suggestions, soft-deleted records** | entries written only at confirmation; draft rule in F-006; `removal` checked; capture items never a source | TS-09 |
| T-08 | E3 | **Spoofing / tampering**: a request sets the follower, author, noter, item author, actor, scope or sensitivity | none in any input schema (`additionalProperties: false`); set from the token and the item read as the user; scope and sensitivity by `child-of` | TS-01, TS-08, TS-14 |
| T-09 | E3 | **Tampering**: retries or two tabs create duplicates; a mention twice notifies twice | UUID v5 ids from natural keys (a mention: author, colleague, record, Canberra day; DEC-F035-11); read-back on conflict; kept replies decided again before replay (P7) | TS-10, TS-11, TS-12 |
| T-10 | E4, E5 | **Tampering / repudiation**: an activity entry changed or deleted to rewrite what happened | append-only (RS-36; no edit or delete right for any role); actor from the token (`actor-is-caller`) | TS-08, TS-14 |
| T-11 | E4 | **Repudiation / integrity**: a change saved without its entry, or an entry without its change | entry in the same change set; a failed set saves neither | TS-14 |
| T-12 | E3 | **Repudiation**: a follow, mention outcome or mark not in the change history | store history for row changes; F-006 access log for not-sent outcomes | TS-15 |
| T-13 | E1 | **Tampering (script injection)**: a record name or subject with markup runs in the feed | React text only; no `dangerouslySetInnerHTML` (scan) | TS-22, TS-25 |
| T-14 | E1, E2 | **Spoofing**: forged token or claimed role | identity and roles only from the validated token (BE-08, BE-09); mock tokens work only on mocks, in simulated mode, and no mock is deployed to a client (F-005 control) | TS-02 |
| T-15 | E2, E3 | **Denial of service**: unbounded reads or mentions | caps (500 followed, 500 owned, `whereIn` 100, page ≤ 100, picker ≤ 20, mention ≤ 10); body limit 413; rate limit 429 | TS-02, TS-19, TS-27 |
| T-16 | E1, E3 | **Disclosure outside the hub**: an item, mention or mark sent by mail, Teams, a SaaS product, a report or a portal (FS-SOC-06, D20) | no sender, share, embed or export path in F-035; nothing-leaves scan | TS-16, TS-25 |
| T-17 | E5 | **Elevation (advisory)**: the real store role lets a user create an activity entry, follow, mention or mark directly, outside the hub doors, or read another user's party-only rows | hub doors are the only writer the hub offers; store column/row security for party-only rows and append-only tables are sandbox items | OI-F035-02 (sandbox, a person); residual |
| T-18 | E6 | **Disclosure**: real data in the pack | cast only; simulation domains; plan text screened and in the writing audit (WVR-002) | TS-28 |

## LINDDUN (new data flows)

| Flow | Threat | Control | Test |
|---|---|---|---|
| F1 user → follow → store | **Linkability / detectability**: what a staff member watches becomes visible to others | party-only; only the follower sees it; no list of a record's followers anywhere | TS-08, TS-10 |
| F2 user → noted mark → item author | **Identifiability / unawareness**: reading behaviour recorded and shown | author only, colleagues who may still open the record only, no counts across records; privacy notice paragraph (FR-024); D12 | TS-12, TS-31; `privacy-assessment.md` |
| F3 user → mention → colleague | **Disclosure**: a mention tells the colleague the record exists | only colleagues who may open it; no free text | TS-11 |
| F4 doors → activity entry | **Non-compliance**: a staff member's work actions profiled | entries are the record's change history (as F-021's commitment history); no score, rank or count per person shown | TS-05; `privacy-assessment.md` |
| F5 reads and refusals → access log | **Disclosure** in the log | ids and actions only, no values | TS-15, TS-32 |

## Residual risks for the security lead

- Party-only rows, append-only tables and the `actor-is-caller` rule are proved on the mock only until sandbox
  (OI-F035-02).
- A user with direct store access could create an activity entry outside the hub (T-17); option 2 of ADR-F035-02 removes
  that at the cost of a second write path (DEC-F035-05).
- The 30-day window and the mock's rebasing both use the Canberra day; a run across midnight is avoided by the injected
  clock (R-07).

## As-built pointer (T081)

- F-005's control applies to T-14 and T-16: mock tokens work only on mocks, and no mock is deployed to a client environment.
- Party-only and append-only rows are proved on the records mock only (RS-36, RS-37); the real store's row security is a sandbox
  check (`sandbox-handoff.md`).
