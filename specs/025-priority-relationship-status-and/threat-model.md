# Threat model (D04) — F-025

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). STRIDE per element and trust
boundary; LINDDUN per new data flow. Every control names its test; pass and fail criteria are in `test-strategy.md`.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Relationship screens and parts (`apps/web/src/features/relationships/*`; F-014 pages and list, F-051 Home row by CR) | browser ↔ backend (B1) |
| E2 Read doors (`api/relationship-doors.ts`; `relationships/*`) | B1; backend ↔ CON-08 as the user (B2) |
| E3 `recordAssessment` and the two refusal doors (`api/relationship-write-doors.ts`, `relationships/assessment-rules.ts`) | B1, B2 |
| E4 Settings doors (`api/relationship-settings-doors.ts`, shared `setting-change.ts`) | B1, B2 |
| E5 F-006 rule change (CR-F025-01) and records mock RS-22 (CR-F025-02) | B2 |
| E6 `listStakeholders` change (CR-F025-03) | B1, B2 |
| E7 Pack, seeds and relationship answer key | build time only |

## STRIDE

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| T-01 | E2, E6 | **Information disclosure**: an opinion value (status, sentiment, scores, comment) reaches a user without the column profile | `hiddenFieldsOf` decides; no assessment read for a non-holder; store column security (x-secured) as a second layer | TS-05 |
| T-02 | E2, E6 | **Disclosure by derivation**: order, position, map placement, cell count, filter result or needs-attention reason reveals a hidden status to a non-holder | `assessmentAccess: false` with no rows, total, points or cells; stakeholder list filter 400; needs-attention order by owned, then name; status reason only for holders | TS-05, TS-16, TS-20 |
| T-03 | E2 | **Disclosure** of a record the user may not open in a list, count, point, cell, cell list or Home row (Retail-facing to Network; restricted to non-cleared) | read as the user; every count over returned rows; 404 one body; organisation with all people hidden gives no row | TS-03, TS-04, TS-15 |
| T-04 | E2 | **Disclosure** through filters (owner, role, organisation): a hidden link or hidden person makes a stakeholder match | role from links read as the user (`peopleSeenInRole`); hidden or unknown id → empty result, same status | TS-04, TS-13, TS-15 |
| T-05 | E3 | **Elevation**: a non-owner, a steward, an owner who lost ownership, or an owner without the profile records an assessment | F-006 `owned-stakeholder-assessment` from current assignments read as the user; F-025 column-profile check; one refusal body | TS-07 |
| T-06 | E3, E5 | **Tampering**: a saved assessment changed or deleted to rewrite history | F-006 refuses edit and delete for every role; RS-22; refusal doors; no change path | TS-08 |
| T-07 | E3 | **Tampering / spoofing**: a request sets `assessedBy`, `assessedOn`, scope, sensitivity or `priorityScore` | input schema has none (`additionalProperties: false`, `not_settable`); backend sets who and when; store sets scope and sensitivity from the stakeholder | TS-09 |
| T-08 | E3 | **Tampering**: a retry or race creates duplicates or loses an owner's save | kept reply + UUID v5 id + read-back; different callers different ids | TS-10 |
| T-09 | E3 | **Elevation via kept reply**: a repeat replays a reply to a caller since refused | F-006 decision before every replay (P7) | TS-10 |
| T-10 | E4 | **Elevation / tampering**: a non-administrator changes weights or thresholds to reorder or hide stakeholders | F-006 configuration rights (hub administrator only); change history | TS-12, TS-28 |
| T-11 | E4 | **Tampering**: a malformed or all-zero setting breaks the views or flags everyone | schema + `weights_invalid`, `statuses_invalid`, `days_invalid`; earlier kept; missing or unreadable → fail closed | TS-12 |
| T-12 | E2, E3 | **Repudiation**: an opinion read or a refused save not logged | F-006 one entry per request with field names and count; refusal logged; fail closed `log_unavailable` | TS-06 |
| T-13 | E2 | **Disclosure** of values in logs, notifications or feed | access log holds names and counts only; no F-025 log line holds a value; nothing sent | TS-38 |
| T-14 | E1 | **Spoofing**: forged identity or role in a request | identity and roles only from the validated token (BE-08, BE-09) | TS-02 (401) |
| T-15 | E2 | **Denial of service**: unbounded reads | 1,000-row caps with `complete: false`; page size ≤ 100; history ≤ 200; rate limit 429 | TS-19, TS-33, TS-26 |
| T-16 | E1 | **Disclosure** of the score as a number in the browser (Q3) | no door returns it; JSON scan; screen scan | TS-13, TS-22 |
| T-17 | E7 | **Disclosure**: real data or unprofessional opinion about a person in the pack | cast only; simulation domains; comments screened and in the writing audit (WVR-002) | TS-34 |
| T-18 | E5 | **Spoofing / tampering (advisory)**: the real store role lets a user create an assessment outside the hub door, for a stakeholder they do not own | hub doors are the only writer the hub offers; change history names the creator; the store role (create only for owners, no update or delete) is a sandbox item | OI-F025-02 (sandbox, a person); residual |

## LINDDUN (new data flows)

| Flow | Threat | Control | Test |
|---|---|---|---|
| F1 owner → `recordAssessment` → store | **Non-compliance / unawareness**: opinion about a named person recorded without care | M-01 reminder (BRU-14); owner-only; append-only with history | TS-21, TS-07 |
| F2 store → priority list, map, heat map → holder | **Linkability / identifiability**: ranking named people (automated-decision relevant, DC-09) | no score shown (Q3); only column-profile holders; D12 | TS-13, TS-05; `privacy-assessment.md` |
| F3 store → needs-attention, Home row → any user | **Detectability**: a non-holder infers a hidden status from being listed | status reason only for holders; order never by status | TS-05, TS-16 |
| F4 store → stakeholder list → any user | **Detectability** through the status filter | filter refused for non-holders; chip masked | TS-20 |
| F5 reads → access log | **Disclosure** in the log itself | field names and counts only | TS-06, TS-38 |

## Residual risks for the security lead

- Column security, row security and the append-only and owner-only store role are proved on the mock only until
  sandbox (OI-F025-02).
- An assessment created directly in the store by a user whose store role allows it (T-18) is not prevented by the hub.
- The F-006 column-profile holders are a placeholder (A-06); who sees opinion-derived views stays restrictive until the
  compliance owner decides Q2 (G2 note).

## As built (T094)

- **Mock tokens (pointer to the F-005 control):** mock tokens work only on mocks, in simulated mode, and no mock is deployed to a client. F-025 adds no token path; every door verifies the caller as F-006 does. tests/system/relationship-request-limits.test.ts shows 401 for no, malformed, wrongly signed and expired tokens, and that a claimed role changes nothing.
- **Log scan:** no comment or assessment value reaches a backend log line or an access-log entry (tests/security/relationship-no-values-logged.test.ts).
