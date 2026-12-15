# Threat model (D04) — F-023

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). STRIDE per element and trust
boundary; LINDDUN per new data flow. Every control names its test; the pass and fail criteria are in
`test-strategy.md`.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Risk screens (`apps/web/src/features/risks/*`) | browser ↔ backend (B1) |
| E2 Risk read doors (`api/risk-doors.ts`) | B1; backend ↔ CON-08 as the user (B2) |
| E3 Risk write doors (`api/risk-write-doors.ts`) | B1, B2 |
| E4 Escalation doors and rules (`api/risk-escalation-doors.ts`, `risks/escalation.ts`, `risks/escalation-recipients.ts`) | B1, B2 |
| E5 Settings doors (`api/risk-settings-doors.ts`, `risks/rating-bands.ts`) | B1, B2 |
| E6 CON-08 and records mock changes (CR-F023-01): three new tables, RS-20, RS-21 | B2 |
| E7 Escalation event rows (hand-off to F-032) | B2; later F-032's own boundary |
| E8 Pack, seeds and risk answer key | build time only |

## STRIDE

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| T-01 | E2 | **Information disclosure**: a hidden risk reaches a list, total, filter value, cell count, escalated list or page | F-006 read sequence on every door as the user; counts worked out over returned rows only; 404 one body | TS-03, TS-04, TS-21 |
| T-02 | E2 | **Disclosure** through a role filter: a hidden link makes a risk match, hinting at a hidden person | links read as the user; store `hasRole` not used (R-11) | TS-20 |
| T-03 | E2, E3 | **Disclosure** by a hidden person, issue or interaction id sent in a link or relation request (existence oracle) | read as the user first; hidden = unknown; one body `record_not_found` | TS-18, TS-19 |
| T-04 | E2 | **Disclosure** on the risk page: hidden linked people, related records or counts | each list filtered to records the user may open; `counts` = list lengths | TS-22, TS-18, TS-19 |
| T-05 | E4 | **Disclosure** to an escalation contact who may not open the risk (named, notified, or told the title) | recipients only if `mayOpen(accessOfNamedUser(contact), risk)`; others counted, never named | TS-13 |
| T-06 | E4, E7 | **Disclosure** of sensitive content through the event (description, actions) to a `general`-only channel (SYS-003) | event schema has 8 fields only, `additionalProperties: false`; RS-08 refuses others | TS-13, TS-38 |
| T-07 | E7 | **Disclosure** after a sensitivity rise: an event's earlier recipient still notified | event rows are `child-of` the risk (move with it); F-032 re-decides at delivery (`escalation-event.md`) | TS-13 (F-023 side); F-032's test (named in OI-F023-05) |
| T-08 | E4 | **Elevation**: a user who may update the risk but is not owner or S&E Lead escalates or clears | owner test or F-006 `approve` `risk-escalation` (CR-F023-02), plus `edit` | TS-12, TS-37 |
| T-09 | E3 | **Elevation**: naming an owner who cannot own (Executive, Approver, hidden) to give or move "own" rights | owner rule with the named user's access | TS-09 |
| T-10 | E3 | **Tampering**: typing a rating, or setting escalation, status or state through update | `RiskChange` has no such property; RS-08 refuses a write of the read-only `srih_rating`; only dedicated doors change them | TS-05, TS-07 |
| T-11 | E4 | **Tampering**: closing or archiving an escalated risk to make the escalation vanish | domain refusal; R-INV-2 | TS-10 |
| T-12 | E6, E7 | **Tampering / repudiation**: editing or archiving history or event rows to hide an escalation | RS-21 create and read only; real store role create and read (OI-F023-02); change history keeps who and when | TS-17, TS-23 |
| T-13 | E4 | **Tampering**: two escalations at once or a retry giving two events or a flag without event | one change set on `If-Match`; event id UUID v5 of (risk, version); write-once read-back | TS-14, TS-16 |
| T-14 | E5 | **Elevation**: a non-administrator changes the matrix or contacts (to hide a red band or redirect escalation) | F-006 `edit` on configuration = hub administrator only | TS-06, TS-13 |
| T-15 | E5 | **Tampering**: a malformed matrix (band without colour, oversize value) breaking every screen | schema + `matrix_invalid`; earlier matrix kept; a missing row fails closed to "No band set" | TS-06 |
| T-16 | E1 | **Spoofing**: a forged identity or role in a request | identity and roles only from the validated token (BE-08, BE-09) | TS-02 (401 for no token, F-006's suite) |
| T-17 | E2, E3 | **Denial of service**: unbounded lists or counts | 1,000-risk cap, `complete: false`; page size ≤ 100; rate limit 429 | TS-11, TS-29, TS-31 |
| T-18 | E2, E3 | **Repudiation**: a restricted read or a refused write not logged | F-006 logging steps; fail closed with `log_unavailable` | TS-22, TS-08 |
| T-19 | E3 | **Elevation via kept reply**: a repeat of a key replays a reply to a caller since refused | F-006 decision before every replay (P7) | TS-08 |
| T-20 | E8 | **Disclosure**: real data in the pack | cast only, simulation domains, screening, writing audit | TS-33 |
| T-21 | E3 | **Elevation / tampering**: a user with `edit` on risk A sends the id of a link on risk B, a link on an interaction, or a relation of another risk, and has it archived | the link's `artefact`, or the relation's `risk`, must equal the risk in the path, read as the user; otherwise the one 404 and no write | TS-18, TS-19 |
| T-22 | E6, E7 | **Spoofing / tampering (ADVISORY)**: history and event rows are written as the user, so a user whose store role may create them could add a false row outside the doors (a false escalation record, or a message to chosen recipients) | no hub door writes them except escalate and clear; change history names who created each row; F-032 sends only an event that matches the risk's current flag, level, who and when (`escalation-event.md`, OI-F023-05); the store role is checked in sandbox (OI-F023-02) | TS-02 (no other writer); F-032's test of a non-matching event (OI-F023-05). A false history row stays a residual risk |
| T-23 | E6 | **Elevation**: the store's own roles let a user write a link or relation without `edit` on the risk, past the backend's rule | the backend is the only hub path (no direct call); real store roles for `srih_link` and `srih_riskrelation` are set and checked by a person (OI-F023-11) | TS-18, TS-19 (hub path); sandbox check (OI-F023-11) |
| T-24 | E2 | **Disclosure**: the clearing note shows text to a user from whom the description is hidden (F-006 hides fields by their own name) | the backend masks `riskEscalation.note` whenever `risk.description` is hidden; the real store's column security mirrors it (OI-F023-10) | TS-22 |

## LINDDUN (new data flows)

| Flow | Threat | Control | Test |
|---|---|---|---|
| F1 Escalation: who flagged, recipients (hub users) into the event | **Identifiability / disclosure**: recipients list shows who leadership contacts are | only hub users who may open the risk; no door returns the event (E-4); class `general-personal` | TS-13, TS-38 |
| F2 Clearing note on the history | **Disclosure / content awareness**: a note naming a stakeholder's opinion | class `sensitive`, masked whenever `risk.description` is hidden (T-24); UI prompts "why the escalation is cleared" (work reason); no opinion field (privacy-assessment P-02) | TS-22 |
| F3 Risk linked to named stakeholders with a rating | **Linkability / profiling**: a rating read as a score of the person | "rating" never beside a person, organisation or relationship; person pages show no rating or band | TS-24, TS-25 |
| F4 Escalation contacts setting | **Detectability**: a user learns a contact exists for a risk they cannot see | contacts listed only to the hub administrator; the escalating user sees counts only | TS-13, TS-06 |
| F5 Pack and answer key | **Non-compliance**: invented people resemble real ones | name screening, writing audit (decision 5, WVR-002) | TS-33 |

## Residual risks for the security lead

- Mock-only proof of RS-20 (rating) and RS-21 (append-only) until a person runs sandbox (OI-F023-01, OI-F023-02).
- Delivery-time re-decision of recipients, and the check of an event against its risk, depend on F-032 (OI-F023-05).
- The hub does not prevent a false history row written straight to the store by a user with create rights (T-22).
- Column security on the note, and store roles for links and relations, are proved only in sandbox (OI-F023-10,
  OI-F023-11).
