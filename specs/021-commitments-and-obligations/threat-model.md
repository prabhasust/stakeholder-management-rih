# Threat model (D04) — F-021 Commitments and obligations

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). The draft uses STRIDE per element
and trust boundary, and LINDDUN per new data flow. Every control names its test. The pass and fail criteria are given
in short below and in full in `test-strategy.md`. No threat is marked as closed by this document.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Commitment screens (`apps/web/src/features/commitments/*`: list, board, page, form, close, cancel, owner and consulted-and-informed dialogs, removed list; Home summary, count, card and tile; the follow-up place and the timeline quick action) | browser ↔ backend (B1) |
| E2 Commitment read doors (`listCommitments`, `getCommitmentBoard`, `getCommitment`, `getMyCommitmentsSummary`, `listRemovedCommitments`) | B1; backend ↔ CON-08 as the user (B2) |
| E3 Commitment write doors (`createCommitment`, `updateCommitment`, `deleteCommitment`, `changeCommitmentStatus`, `changeCommitmentOwner`, `changeConsultedAndInformed`, `addCommitmentPersonLink`, `endCommitmentPersonLink`, `removeCommitment`, `restoreCommitment`) | B1, B2 |
| E4 Register lists and timeline entries (F-014 lists by CR-F021-03; the `commitment` timeline entry kind; the "Add commitment" follow-up place) | B1, B2 |
| E5 Reminder schedule setting `commitment.reminders` (F-006 setting-change door with its validator, CR-F021-02) | B1, B2 |
| E6 CON-08 and records mock changes (CR-F021-01): new fields, status enum, `commitment-history` table with RS-22, restore extended (RS-12), consulted and informed read by `listRelated` | B2 |
| E7 Reminder answer (`packages/commitment-rules/due-reminders.ts`, the background service's reminder reader and the `commitment-reminders-check` job, CR-F021-06) | background service ↔ CON-08 as the listed service identity (B3, **new**, only if DEC-F021-01 is approved); hand-off to F-032 |
| E8 Pack, seeds and commitment answer key | build time only |

## STRIDE

| ID | Element | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|
| T-01 | E2 | **Information disclosure**: a hidden commitment is counted in a list `total`, `groupTotals`, a board column `total`, a pinned group, the Home `dueThisWeek` or `dueSoonTotal`, or a filter value | F-006 read sequence as the user on every door; every number is worked out over the rows returned to that user only; no store aggregate or service count (P6, P7) | TS-04, TS-19, TS-21, TS-29. Pass: for every seeded user, every number equals the answer key, and the canary commitment `COM-CANARY` adds 0 for a Network user. Fail: any number differs or includes a hidden case |
| T-02 | E2 | **Disclosure** by direct link: `getCommitment` for a hidden id answers differently from a missing id | 404 with one body for hidden and missing (FS-ACC-04) | TS-03, TS-04. Pass: same status and body bytes for hidden and missing ids. Fail: any difference |
| T-03 | E2 | **Disclosure** through the role filter: a hidden link makes a commitment match, hinting at a hidden person | links read as the user, only for commitments already visible; a cut-short read gives `complete: false` (R-10) | TS-20. Pass: `COM-HIDDEN-PERSON` never matches a role held only on the hidden link. Fail: it matches |
| T-04 | E2 | **Disclosure** by keyword: `q` finds a word in a commitment the user may not open | `q` matched only over titles already read as the user; never logged (BE-20) | TS-04, TS-19. Pass: the canary phrase of `COM-CANARY` gives 0 rows to a Network user. Fail: ≥ 1 row |
| T-05 | E3 | **Disclosure (existence oracle)**: a consulted or informed id probes whether a person or hub user exists | one refusal `name_not_allowed`, the same body for an unknown id, a non-hub user and a hub user who may not open the commitment | TS-10. Pass: the three bodies are byte-identical apart from the request id. Fail: any other difference |
| T-06 | E3 | **Disclosure**: a person id or source interaction id sent in a write probes a hidden record | read as the user first; hidden = unknown; `record_not_found` / `source_not_openable` with one body each | TS-07, TS-24, TS-26. Pass: identical refusal for hidden and unknown. Fail: different |
| T-07 | E2 | **Disclosure on the page**: hidden linked people, hidden consulted or informed users, a hidden or removed source interaction, or their counts shown | each list filtered to what the viewer may open; `counts` = list lengths; `madeTo.state = hidden` names nobody; `source` null (FR-024, FR-028) | TS-23, TS-26. Pass: `COM-HIDDEN-PERSON` shows "Hidden" and `COM-HIDDEN-SOURCE` no source, with counts that leave them out. Fail: a name, id or count of the hidden record |
| T-08 | E2 | **Disclosure**: the history closure note shows text to a user from whom the description is hidden (F-006 hides fields by their own name) | the backend masks every `history[].closureNote` whenever `description` is hidden and names `historyClosureNote` in `maskedFields`; real store column security to mirror it (OI-F021-06) | TS-27. Pass: the note is null for a user below the commitment's clearance. Fail: the text is returned |
| T-09 | E7 | **Disclosure**: a reminder names, or would reach, a user who may not open the commitment (lost access, moved scope, raised sensitivity) | each recipient kept only if `mayOpen(accessOfNamedUser(user), commitment)` at the time the answer is worked out; the rest are counted in `notRemindedCount`, never named; F-032 re-decides at delivery (OI-F021-07) | TS-16. Pass: 0 recipients who may not open, for every date T−1 to T+21. Fail: ≥ 1 |
| T-10 | E7 | **Disclosure** of a sensitive or restricted commitment's title or due date in a reminder bound for a `general`-only channel (SYS-003; **G2 condition 1**) | the reminder carries `kind`, `days`, `title` and `dueDate` only when `sensitivity = general`; otherwise all four are null and the reminder holds only its reference and link (data-model §4; R-5); no description, closure note, links, people or stakeholder names in any reminder; recipients are hub user ids only | TS-16. Pass: `COM-REM-SENSITIVE`, `COM-REM-RESTRICTED` and `COM-RESTRICTED` reminders have null kind, days, title and due date, and no reminder has a name or email. Fail: any kind, days, title, date, name or email on them |
| T-11 | E7 | **Elevation**: the background service identity reads more than the reminder needs (descriptions, notes, links, other tables), or reads at all without being listed | the read is built only after the owner lists the DEC-F021-01 use (option A, narrowed) in the catalogue (P6); the reader is a two-step read: step 1 asks only id, owner, due date, status and sensitivity (with scope, state, removal), step 2 asks `title` only for a `general` commitment; the mock's RS-23 refuses the service identity anything else; sandbox role limited to those columns (OI-F021-01) | TS-18 (blocked until the listing). Pass: any unlisted column or table, and the title of any commitment above general, is refused for the service identity. Fail: it is returned |
| T-12 | E7 | **Elevation via the service identity**: a user token reaches the reminder read, or the reminder answer is returned to a user | the reader exists only inside the background service; no backend-for-frontend door returns reminders; RS-23 accepts only the service identity and refuses a user token on that path | TS-18, TS-02. Pass: no served door returns a reminder; a user token is refused. Fail: otherwise |
| T-13 | E3 | **Tampering**: closing to Done without a note, or cancelling without a reason, through the API directly | `closure_note_required` / `cancel_reason_required` in the door before any store call; C-INV-1 | TS-11. Pass: 0 closes without a note. Fail: any |
| T-14 | E3 | **Elevation**: a user who may not update the commitment moves its card (sends `changeCommitmentStatus` without the control) | F-006 `edit` decided on every request; `moveTargets` empty for that user | TS-21, TS-11. Pass: 403 and no change. Fail: a status change |
| T-15 | E3 | **Elevation**: naming an owner who cannot own (Executive only, Approver only, Relationship Owner only, hidden) to give or move "own" rights | owner rule `mayOwnRecord` on the named user's current access (CR-F021-08) | TS-09. Pass: `owner_cannot_own` and the earlier owner kept. Fail: owner changes |
| T-16 | E3 | **Elevation**: naming a consulted or informed user is used to grant access | naming writes only the association; F-006 rights do not read it | TS-10. Pass: a newly named user who could not open the commitment still gets 404. Fail: 200 |
| T-17 | E3 | **Tampering**: hard delete, or a soft-delete right used to archive and the other way round | `deleteCommitment` is always 403 `never_deleted`; `removalAllowed` extended to commitments (CR-F021-02 A) | TS-13. Pass: 0 deletes; a cross-kind removal or restore is 403. Fail: otherwise |
| T-18 | E6 | **Tampering / repudiation**: editing or archiving history rows to hide a slipped due date or a close | RS-22: `commitment-history` is create and read only; the real store role is create and read (OI-F021-03); F-006 change log keeps who and when | TS-05, TS-27. Pass: update or archive of a history row is refused. Fail: accepted |
| T-19 | E6 | **Spoofing / tampering (advisory)**: history rows are written as the user, so a user whose store role may create them could add a false row outside the doors | no hub door writes them except the change sets of E3; F-006 change log names the creator; a false row stays a residual risk | TS-02 (no other writer). Residual |
| T-20 | E5 | **Elevation / tampering**: a non-administrator changes the reminder schedule (to silence reminders) | F-006 `edit` on configuration = hub administrator only; validator for `commitment.reminders` (CR-F021-02 C) | TS-17. Pass: 403 for every other role; an invalid value refused and the earlier one kept. Fail: change accepted |
| T-21 | E5, E7 | **Denial of service**: an unreadable or malformed schedule stops reminders without anyone knowing | unreadable → no reminder (fail closed) and a support alert; users see no error (FR-016) | TS-17. Pass: alert raised, 0 reminders, no user-facing error. Fail: silent stop or guessed schedule |
| T-22 | E3 | **Elevation via a kept reply**: a repeated Idempotency-Key replays a reply to a caller whose access has since changed (P7) | F-006 decides again before any kept reply; a refused repeat is refused and logged like a first call | TS-08. Pass: the repeat after removing access is 403/404. Fail: the kept 200 |
| T-23 | E3 | **Tampering**: two saves at once (board moves, owner changes) silently overwrite | `If-Match` on every change; a change set on the commitment's version; 412 keeps the other change | TS-08. Pass: one wins, one 412. Fail: both 200 |
| T-24 | E4 | **Disclosure** through the register lists, the Commitments tab, "Next steps" or the timeline: a hidden commitment, a hidden linked person or a removed commitment appears | the F-014 list and the timeline kind read as the user through F-006; removed and cancelled commitments are not entries; the register list keeps F-014's rule | TS-25, TS-04. Pass: lists and entries equal the answer key per user. Fail: any extra item |
| T-25 | E3 | **Tampering**: ending a link of another commitment or interaction through a commitment the user may edit | the link, read as the user, must be active with `artefact = {id}`, else the one 404 `not_on_this_commitment` | TS-24. Pass: 404 and no change. Fail: archived |
| T-26 | E2, E3 | **Denial of service**: unbounded lists, columns or bodies | 1,000-commitment cap with `complete: false`; 25 per column; page size ≤ 100; body limit 20,000 characters (CR-F021-07); rate limit 429 | TS-19, TS-21, TS-33. Pass: caps hold; 413 over the limit. Fail: otherwise |
| T-27 | E2, E3 | **Repudiation**: a restricted read or a refused write not logged | F-006 logging steps; fail closed with `log_unavailable` | TS-27. Pass: entry for every restricted read; 503 when the log cannot be written. Fail: content shown without a log entry |
| T-28 | E1 | **Spoofing**: identity or roles forged in a request | identity and roles only from the validated token (BE-08, BE-09) | TS-02 (401 without a token). Pass: 401. Fail: data returned |
| T-29 | E8 | **Disclosure**: real data in the pack or the answer key loaded into the hub | cast only, simulation domains, screening, writing audit; the answer key is never loaded by the hub or a mock | TS-30, TS-31. Pass: checks pass; no hub import of the key. Fail: otherwise |

## LINDDUN (new data flows)

| Flow | Threat | Control | Test |
|---|---|---|---|
| F1 Reminder answer: commitment reference, link and recipients (hub user ids) to the background service, then F-032; plus kind, days, title and due date for a `general` commitment only | **Identifiability / disclosure**: the answer shows who is reminded about what; title, date or kind of a sensitive commitment leaves through Teams or mail | recipients only users who may open; ids only, no names or emails; kind, days, title and due date only for `general` commitments; F-032 re-decides at delivery (OI-F021-07) | TS-16, TS-18 |
| F2 Consulted and informed users | **Linkability / detectability**: viewers learn who is involved in a commitment; a name probe shows who exists | shown only to users who may open the commitment, and only names the viewer may see; one refusal body for unknown and hidden (T-05); naming grants no access | TS-10 |
| F3 Commitment history (owner changes, due-date moves, closure notes, `actedBy`) | **Content awareness / disclosure**: the history reads as a record of a person's reliability; a note names a stakeholder's opinion | history shows facts about the commitment only (date, owner, status); the note is class `sensitive`, masked with the description (T-08); no opinion field; the owner filter gives no count, rank or measure per person (OI-F021-05) | TS-27, TS-19 |
| F4 Owner filter and Home count | **Profiling**: overdue counts per owner read as a performance score | no per-person count or ranking in any F-021 view; the Home count is the user's own; accountability views are F-026's and use this rule (OI-F021-05) | TS-19, TS-29 |
| F5 Pack and answer key | **Non-compliance**: invented people resemble real ones | name screening, writing audit (decision 5, WVR-002) | TS-30 |

## Residual risks for the security lead

- The background reminder read needs a second CON-08 service use. It is built only after the owner lists it (DEC-F021-01, option A narrowed: title read for `general` commitments only), and its
  store role is proved only in sandbox (OI-F021-01).
- Proof that RS-22 makes `commitment-history` append-only, and that restore is limited, comes from the mock only until
  a person runs sandbox (OI-F021-03).
- Store roles for associating and disassociating consulted and informed users are proved only in sandbox (OI-F021-02).
- Column security on the history closure note is also sandbox only (OI-F021-06).
- Delivery-time re-decision of recipients and the mute choices depend on F-032 (OI-F021-07).
- The hub cannot stop a false history row written straight to the store by a user with create rights (T-19).

## Sources used

As `plan.md` "Sources used".
