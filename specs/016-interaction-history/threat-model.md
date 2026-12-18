# Threat model (D04) — F-016

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). STRIDE per element and trust
boundary; LINDDUN per new data flow. Every control names its test in `test-strategy.md`, where the pass and fail
criteria are.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Timeline block and interaction screens (`apps/web/src/shared/timeline/*`, `apps/web/src/features/interactions/*`) | browser ↔ backend (B1) |
| E2 Interaction and timeline doors (`services/bff/src/api/interaction-*.ts`) | B1; backend ↔ CON-08 as the user (B2) |
| E3 Entry-kind registry and merge (`services/bff/src/timeline/*`) | B2 |
| E4 Draft rule, removal rights, owned-stakeholder grant (F-006, CR-F016-02) | in process |
| E5 Source door over the mail, calendar and documents gateways | backend ↔ CON-02/03/05 as the user (B5) |
| E6 CON-08 and records mock changes (CR-F016-01; RS-20) | B2 |
| E7 Pack 2.8.0, seeds, interaction answer key | build time only |

## STRIDE

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| T-01 | E2, E3 | **Information disclosure**: a hidden interaction, link or person reaches a timeline, entry, filter choice or total | F-006 read sequence on every store call; second check per row; people only from links and people read as the user; counts never returned | TS-04, TS-08, TS-03 |
| T-02 | E2, E3 | **Information disclosure**: a hidden person on a visible interaction is revealed by a count, "+n", array length or gap | entries carry visible people only; no count field anywhere in the contract; raw body scan | TS-08 |
| T-03 | E2, E4 | **Information disclosure**: another user's draft seen by a role with view in scope (S&E Lead) on any surface, or by its direct link | draft rule in F-006 (CR-F016-02 A), `draftOwner` on every interaction query, RS-20; one 404 body | TS-07 |
| T-04 | E2 | **Information disclosure (inference)**: a role or person filter matches through a hidden link, so a user learns a hidden person's role | role and person filters re-checked over visible links only (data-model §4) | TS-09 |
| T-05 | E2 | **Information disclosure (oracle)**: a person id sent in a request (people grid, person filter) tells whether a hidden person exists | read as the user first; hidden = unknown, one 400 body | TS-12, TS-09 |
| T-06 | E2, E4 | **Elevation**: a non-owner confirms or edits a draft; a Relationship Owner edits an interaction not linked to a stakeholder they own | F-006 decisions; owner-only draft rule; `owned-stakeholder-link` facts read as the user | TS-07, TS-14, TS-16 |
| T-07 | E2, E4 | **Elevation**: an S&E Lead restores an archive or a Data Steward a soft delete; a person who lost the role restores | restore decided with the condition equal to `removal`; rights from the token at the time of the request | TS-24, TS-25 |
| T-08 | E2 | **Tampering / repudiation**: a hard delete, or a removal or restore without who and when | no delete route (always 403); `state` + `removal`, F-006 change log before the store call, store history | TS-02, TS-25, TS-37 |
| T-09 | E2 | **Tampering**: a retry creates two interactions, or a stale save overwrites another | `Idempotency-Key` with `once()`; `If-Match`; one change set | TS-13 |
| T-10 | E2 | **Tampering**: an interaction saved without its links (half a change set) | `applyChangeSet` all or nothing (CR-F016-01 F) | TS-13, TS-28 |
| T-11 | E2 | **Spoofing / elevation**: owner, status, scope or role taken from the body | not in the request schemas (`additionalProperties: false`); owner = token user; scope must be one the user holds | TS-01, TS-10 |
| T-12 | E1 | **Information disclosure**: keyword or filters in the address, history or browser storage | POST query doors; filter state in memory only | TS-05, TS-33 |
| T-13 | E2, E3 | **Denial of service**: unbounded timelines, organisation roll-ups, filter-choice scans, large bodies | pages ≤ 100; ≤ 3 store pages per post-filtered call; roll-up ≤ 300 people in ≤ 3 chunks; choices scan ≤ 1,000 entries; body ≤ 32,000 characters on two routes only (CR-F016-05); rate limit | TS-32, TS-10 |
| T-14 | E5 | **Information disclosure**: "View source" opens another user's email or event, or a document outside the user's folders | gateways read as the signed-in user, `/me` paths only; documents through the gateway's `canSee`; header only | TS-21 |
| T-15 | E5 | **Information disclosure (oracle)**: "View source" tells a non-owner whether another user's email still exists | DEC-F016-10: a non-owner whose own mailbox does not hold the message is told `source_not_yours` when the connector answers `not_found`, whether the message exists or not; only the owner is told `source_gone`. A non-owner who holds the same message in their own mailbox gets `opened`: that is their own mail, not an oracle | TS-21: pass when a non-owner's answer for an existing message and for a removed one are byte-identical, and a non-owner holding the message gets `opened`; fail on any difference between the two |
| T-22 | E5 | **Tampering / information disclosure**: a crafted source reference (another user's mailbox, a path with `/` or `..`, a URL for another host, a plain `http` link, a document outside the user's folders) makes the backend read something other than the one item the user may open (G3 item 1) | `parseSourceReference` accepts only a message or event id, an Outlook web link on `outlook.office.com` or `outlook.office365.com` under `/mail` or `/calendar` parsed to an id, or a `driveId/itemId` document reference; everything else is 400 `source` before any connector is called; the request is built from the parsed id only, under `/me`; a document is read through the gateway as the user | TS-21: pass when each crafted reference is 400 naming `source`, nothing is saved and the mail and documents mock request logs gain no entry, and an accepted Outlook link makes exactly one call, under `/me`, for the parsed id; fail on any call, any saved row or any other status |
| T-23 | E5 | **Spoofing / tampering**: a source link that is not `https` (`javascript:`, `data:`, `http:`) is returned as `openUrl` and followed by the browser (G3 item 2) | `openUrlOf` passes only an `https://` address of at most 2,000 characters, otherwise `openUrl` is null | TS-21: pass when no other scheme is ever returned; fail when one is |
| T-16 | E5 | **Information disclosure**: source content copied into the hub, a log or a cache | `SourceView` has no body or content property; no cache; payload-free diagnostics (F-017) | TS-21 |
| T-17 | E2 | **Information disclosure**: an opinion field reaches a user without the profile, an entry, a filter or a log | F-006 `hiddenFields` (null + `maskedFields`); entries have no opinion field; keyword never over notes | TS-15 |
| T-18 | E6 | **Spoofing**: a persona bypasses RS-20 in the mock | RS-20 keyed on the run-bound persona token (existing mock identity rule) | TS-07 |
| T-19 | E7 | **Information disclosure**: a real name or contact in the pack | cast-only people; screening; safety checks; WVR-002 log | TS-29 |
| T-20 | E2 | **Elevation**: a non-administrator changes `interaction.types` or the topic list | F-006 configuration rights (hub administrator only); validator | TS-23, TS-26 |
| T-21 | E2 | **Information disclosure (timing)**: a post-filtered timeline is slower when hidden links match | bounded extra store pages (≤ 3); residual for the security lead (OI-F016-10) | TS-32 |

## LINDDUN (new flows)

| ID | Flow | Threat | Control | Test |
|---|---|---|---|---|
| P-01 | Links → a person's timeline | **Linking / profiling**: one person's whole engagement history assembled in one view | only interactions and people the viewer may open; no score, rank or sentiment shown (A-07); D12 decides whether this is profiling (REG-004) | TS-04; `privacy-assessment.md` |
| P-02 | Notes and stakeholder views | **Disclosure of opinion about a named person** | column profile; masked elsewhere; logged reads; BRU-14 reminder on the form | TS-15 |
| P-03 | View source | **Disclosure / non-compliance**: mail content seen by someone it was not sent to | own mailbox and calendar only; header only; no copy | TS-21 |
| P-04 | Restore list | **Detecting**: who removed what | in scope, right holders only; no names of who removed (only the date) | TS-25 |

## Residual risks for the security lead

- R-T21: post-filter timing (T-21), not padded; proposed accepted because the extra work is bounded (OI-F016-10, before
  G5).
- R-T03: RS-20 in the mock is early warning; the real store's enforcement of drafts beyond the F-006 query filter is
  OI-F016-01 (sandbox).
- R-T14: sandbox "View source" waits for F-017's on-behalf-of exchange (OI-F017-03).

## Sources used

As `plan.md` "Sources used".
