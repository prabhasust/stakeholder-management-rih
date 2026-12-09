# Threat model (D04) — F-018 Capture

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). STRIDE per element and trust
boundary; LINDDUN per new data flow. Each control names its test (`test-strategy.md`); the pass and fail criteria are
stated here in short. Simulated evidence is early warning only (R-06).

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Capture screens, profile page, header control, Home card, session tick (`apps/web/src/features/capture/`) | browser ↔ backend (B1) |
| E2 Outlook add-in page (`apps/outlook-add-in/`, office.js) | Outlook client ↔ add-in page (B6); add-in ↔ backend (B1) |
| E3 Teams tab and its sign-in (`nested-app-sign-in.ts`, `apps/teams-app/`) | Teams client ↔ web app (B7); B1 |
| E4 Capture doors (`api/capture-doors.ts`, `api/capture-write-doors.ts`) | B1; backend ↔ CON-08 as the user (B2) |
| E5 Capture domain (`services/bff/src/capture/`, `interactions/confirmed-write.ts`) | in process |
| E6 Records store, five owner-only tables, RS-21 and the F-006 owner rule (CR-F018-01, CR-F018-02) | B2 |
| E7 Source and attachment paths: CON-02, CON-03 (1.1.0), CON-05 through the gateways | backend ↔ Microsoft 365 as the user (B5) |
| E8 Scenario engine user actions `save-to-hub`, `capture-session-tick` (CR-F018-06) | test only, as the named user |
| E9 Pack 2.13.0, seeds, capture answer key (CR-F018-07) | build time only |

## STRIDE

| ID | Element | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|---|
| T-01 | E4, E6 | **Information disclosure**: another user's capture item, opt-in record, read point, rate record or waiting reference read, listed or counted (S&E lead, Data Steward, administrators, service identity) | F-006 owner rule + RS-21; every read `user eq me`; missing-row answer; tables left out of RS-17 | TS-25, TS-03 | Pass: every other caller gets the 404 body of a missing record and no count. Fail: any field, count or different body |
| T-02 | E4, E6 | **Tampering / elevation**: another user creates, changes or archives a per-user record, e.g. turns someone's matching on | owner rule on create and change; identity only from the token; no user field in any body | TS-25, TS-11 | Pass: refused as missing, nothing changes, calendar mock log has no read. Fail: any write lands |
| T-03 | E4, E5 | **Spoofing**: a save names another user's message or event reference | CON-02/CON-03 read `/me` only with the caller's token; one `source_not_found` / `meeting_not_saved` body | TS-05, TS-09 | Pass: no item, same body for missing and another user's. Fail: item created or body differs |
| T-04 | E5, E7 | **Information disclosure (oracle)**: people matching reveals a person in a hidden scope | matching only over people the user may open now; hidden match = "Not a known stakeholder"; shared addresses never matched | TS-07 | Pass: hidden address renders identical to an unknown one. Fail: any difference in reply |
| T-05 | E5 | **Information disclosure (oracle)**: "Already recorded" reveals a colleague's interaction the user may not open | interactions read as the user (F-006); not found = ordinary item | TS-30 | Pass: reply identical to a source with no interaction. Fail: any mark, owner or id |
| T-06 | E5, E7 | **Elevation / privacy**: a calendar read with no request from the user's session, after opt-out, before opt-in, for an older "on" record (R1), or by matching before the security lead has decided DEC-F018-27 | matching not switched on (a constant, test switch refused outside the simulated harness; TS-48); session-tick door only; decision read before each call and create; R1 newest wins; an `on` counts only under the access it was given (data-model §3); no token stored | TS-12, TS-13, TS-14, TS-16, TS-47, TS-48 | Pass: calendar mock log shows only reads tied to a user request while the newest decision is on. Fail: any other read |
| T-07 | E7 | **Information disclosure**: a private, confidential or personal event offered or stored | CON-03 privacy skip on every route (unchanged), also in `readChosenEvent` | TS-15, TS-09, TS-46 | Pass: zero items, nothing stored. Fail: any item or stored field |
| T-08 | E4, E5 | **Information disclosure**: note text (opinion) in a list, count, reply, message, event or log, or sent to a browser without the column profile | `noteText` column-secured; never in summaries; logged read, fail closed | TS-26, TS-29 | Pass: raw-body and log scans find no note text; masked without profile. Fail: text found |
| T-09 | E4 | **Repudiation**: create, confirm, close, dismiss or opt change without a record | audit entry and `record.change` per step, no content | TS-28, TS-11 | Pass: one entry and one event per step, no content fields. Fail: missing or content present |
| T-10 | E5, E6 | **Tampering**: a calendar-event source sent through F-016's own door, or naming another meeting, at confirm | `SourceAcceptance` `own-capture-item` built only by capture after matching the item's own reference | TS-21 | Pass: refused, nothing saved. Fail: interaction saved |
| T-11 | E5 | **Tampering (race)**: two confirms create two interactions | `withIdentityLock` around check and change set; Idempotency-Key | TS-30, TS-21 | Pass: one interaction, other gets `already_recorded`. Fail: two (residual R-01 across processes) |
| T-12 | E5, E7 | **Information disclosure / P20**: message body, meeting body or attachment content kept by the hub | references only; body shown, never stored; waiting rows hold refs | TS-24, TS-33 | Pass: store scan finds no body or content. Fail: any found |
| T-13 | E7 | **Tampering**: attachment stored in the wrong folder or with no label, or capture calls CON-12 itself | target from the interaction's scope and level read at store time; CON-05 only; label retried by repeat store | TS-31, TS-33 | Pass: folder and label match; no CON-12 call from capture. Fail: mismatch or call |
| T-14 | E2, E3 | **Information disclosure**: a secret, key or application permission in a package; extra Outlook permission | templates filled from profile; `ReadItem` only; package inspection test | TS-34 | Pass: scan finds no secret or app permission; `ReadItem` only. Fail: any |
| T-15 | E2 | **Tampering**: a script other than office.js loaded into the add-in page | CSP allows the hub and Microsoft's office.js host only (DEC-F018-13) | TS-34 | Pass: CSP header has exactly those hosts. Fail: any other host (residual R-02) |
| T-16 | E3 | **Spoofing**: Teams single sign-on fails yet data is shown | no data without a hub token; plain sign-in message | TS-34 | Pass: no record or count rendered. Fail: any |
| T-17 | E5 | **AI / injection**: text in an email, event or note acted on | content treated as data; rendered as text, never HTML; no AI in capture (Q4) | TS-39 | Pass: trap text shown and stored as text, no action. Fail: any action |
| T-18 | E4, E7 | **Denial of service**: matching run or retries exhaust Outlook or the store | one run per user; ≤ 20 pages, ≤ 20 re-reads, ≤ 10 attachments per request (confirm included), ≤ 250 files a message; backend rate limit | TS-17, TS-37 | Pass: limits hold, second run answers `running`. Fail: exceeded |
| T-19 | E4 | **Denial of service**: an oversized note or confirm body | 4,000-character note; 16,000 / 48,000 body limits per route | TS-27, TS-01 | Pass: refused 400 with the limit. Fail: accepted |
| T-20 | E4 | **Information disclosure**: restricted or ring-fenced capture records returned with no access-log entry | `logged-read`, fail closed | TS-29 | Pass: one entry per request; 503 when it cannot be written. Fail: data returned without entry |
| T-21 | E8 | **Spoofing**: a scenario action runs as the engine, not the user | user actions use the named persona credential (F-043 TM-05) | TS-12 | Pass: mock log shows the user's token. Fail: engine token |
| T-22 | E9 | **Information disclosure**: real data or the answer key loaded into the hub | safety checks; answer key test-side only | TS-42 | Pass: safety checks pass; no mock reads the key. Fail: any |
| T-23 | E7 | **Connector**: a fault (down, slow, throttled, bad data, duplicate) reports a save or store that did not happen | F-002 categories; never "saved" when not | TS-06, TS-37, TS-46 | Pass: each mode gives the plain message, nothing doubled or lost. Fail: false success |
| T-24 | E4, E5 | **Tampering**: a confirm names an attachment the item does not list (another message's, or one never storable) to have it fetched and stored | the request carries keys only; they must be exactly the storable attachments of the item's own message, read as the user at confirm, each named once | TS-21 | Pass: 400 `attachment_not_listed`, nothing saved or stored. Fail: any other file stored |
| T-25 | E2, E3 | **Elevation / spoofing**: the app-registration change that lets Teams and Outlook clients request hub tokens (OI-02) lets another client or audience in | only Microsoft's Teams and Outlook client ids pre-authorised, for the hub's own API; no Graph scope; backend token checks unchanged (F-004). **A person makes the change; not made until the security lead approves** | TS-34; sandbox check of the registration by a person | Pass: a token for another audience gets 401; the registration lists only those clients. Fail: accepted, or an extra client or scope |
| T-26 | E4, E5 | **Tampering (race)**: a double save, or a save during matching, makes two items | per-user source lock around look-then-create in both paths | TS-04, TS-17 | Pass: one item, one rate record. Fail: two (residual R-01 across processes) |

## LINDDUN (new data flows)

| Flow | Linking / identifying | Non-repudiation / detecting | Disclosure | Unawareness | Non-compliance | Control | Test |
|---|---|---|---|---|---|---|---|
| Save (add-in → doors → CON-02/03) | Item ties a user to a source | audit is the user's own record | own mailbox only; no body | user chose the item | Q1 | `/me` only; references | TS-04, TS-05 |
| Matching (tick → CON-03) | meetings tied to the user | none beyond audit | own calendar only; private skipped | notice before opt-in; off by default | NFR-PRV-03, DC-07 | R1; decision before each call | TS-12 to TS-16 |
| Opt-in | decisions with the user's own scopes and levels | audit (FR-006) | owner-only, though labelled `hub-wide` (DEC-F018-27) | notice text | FR-006; departs from FR-041's labelling | owner rule | TS-11, TS-14, TS-25 |
| Notes | opinion about people | logged reads | column profile | user wrote it | DC-08 | `noteText` secured | TS-26, TS-27 |
| Attachments waiting | refs to a user's mail | — | refs only; owner sees status | user told on the interaction | P20, Q5 | ADR-F018-04 | TS-33 |
| Capture rate | measures a named staff member | — | own figures only; no team figure | shown to the user | REG-004 candidate | no door for others | TS-36 |
| Already-recorded check | links two users' work | — | read as the user, no reveal | message names the owner only when visible | FS-ACC-04 | ADR-F018-06 | TS-30 |

## Residual risks (for the named owner)

| ID | Residual | Owner |
|---|---|---|
| R-01 | The one-interaction, one-item and attachment locks hold within one backend process only (DEC-F018-08) | Architect, before F-011 runs several instances |
| R-07 | Real store: user depth does not apply the scope and level test to the owner querying Dataverse directly, and a System Administrator cannot be shut out (data-model §8) | Security lead, with OI-10 |
| R-08 | A change of access the hub never sees on an accepted capture request leaves the "on" standing: one that begins and ends with no capture request, and **the capture role lost and given back with the same scopes** (refused requests write nothing). Plan feedback 1 B1 said any change means "off" (data-model §3) | Security lead, with DEC-F018-27 |
| R-02 | office.js comes from Microsoft's host, outside the hub's control (DEC-F018-13) | Security lead |
| R-03 | A meeting rescheduled into a span already read is not offered (ADR-F018-02) | Product owner |
| R-04 | Two "none lost" exceptions: email deleted before storing; waiting reference the user can no longer read (FR-024) | Privacy and compliance owner |
| R-05 | The 30 minutes holds only for users signed in when the meeting ends (OI-05) | Security lead; product owner |
| R-06 | Mocks copy the access rules; evidence for real access comes from the sandbox (NFR-INT-11) | Security lead |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `specs/018-capture/plan.md`, `data-model.md`, `contracts/capture-bff.openapi.yaml` (1.0.0), `contracts/capture-ports.md`, `architecture/change-requests.md` | this stage | current hashes in `governance/packs/018-capture/G3-pack.md` §1 |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
