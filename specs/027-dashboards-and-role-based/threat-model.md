# Threat model (D04) — F-027 Dashboards and role-based reporting

**Ready for review (G3).** Drafted by the agent; the security lead reviews (GTE-SEC-03). STRIDE per element and trust
boundary; LINDDUN per new data flow. Identifiers as `data-model.md`; decisions as `plan.md`. Every threat names its
control and its test; the pass and fail criteria below are restated in `test-strategy.md`. Mock results are early
warning only; report-security evidence comes from the sandbox suite run by a person (P18, NFR-INT-11).

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Dashboards screen and personal-view menu (`apps/web/src/features/dashboards/*`, `apps/web/src/shared/records/personal-views/*`) | browser ↔ backend (B1) |
| E2 Dashboard routes and reports module (`services/bff/src/reports/*`) | B1; backend ↔ CON-10 (B2); backend ↔ CON-08 (B3); backend ↔ access log and outbox (B4) |
| E3 CON-10 connector (`connectors/reports/*`) | B2 |
| E4 SYS-008 reporting service (sandbox, by a person) and its on-behalf-of token exchange | B2 |
| E5 Reports mock (`mocks/reports/*`) | B5 (test-only; mock tokens, run credential) |
| E6 Office-file writer and export files (`services/bff/src/reports/ooxml/*`, `export-content.ts`) | B1 (file leaves the hub to the user) |
| E7 Personal views (`personal-view-routes.ts`, `srih_personalview`, CR-F027-01, CR-F027-02) | B1, B3 |
| E8 Log entries (`report-log.ts`, CR-F027-03) | B4 |
| E9 Pack, `sys-008` seed and reports answer key | build time only |

## STRIDE

| ID | Element | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|---|
| S-01 | E2, E3 | **Spoofing**: a reporting call made with a service identity, its rows filtered afterwards | Port refuses `kind: service` (`forbidden`) and any call without a user; no fallback identity (FR-013) | T-ID-01 | Pass: 0 calls without the viewer's token in the mock's log, service caller refused before any call. Fail: any call with another identity |
| S-02 | E1, E2 | **Spoofing**: a request without a valid hub token reaches a dashboard or personal-view route | F-004 token validation on every route; 401 `not_signed_in`, no data | T-VIEW-02 | Pass: 401 on all ten routes. Fail: any 200 or data |
| S-03 | E4 | **Spoofing / elevation (sandbox)**: the on-behalf-of exchange to the Power BI audience gets the wrong audience or scope, the exchanged token is kept too long or shared between users, or the BFF's confidential-client credential leaks | One audience and the two delegated permissions only (DEC-F027-07); exchanged token in memory per user until `exp` at most; credential in the key store, used only for the exchange; exchange failure → 503 `unavailable` (DEC-F027-23) | T-OBO-01 (security lead, before the first sandbox run) | Pass: token audience and scopes as recorded; no token in logs; a second user never receives the first's token. Fail: any of these |
| S-04 | E5 | **Spoofing**: the mock accepts a real token or a call without its run credential | RPT-01: mock JWT from the identity mock and the run credential required; a real issuer's token → 401 | T-MCK-02 | Pass: real-issuer token and missing credential both 401. Fail: 200 |
| T-01 | E3 | **Tampering**: a malformed or crafted reply (unknown column, wrong type, extra table) is counted | `mapping.ts` validates each row against the table's `x-dataset` schema; unknown key or type → `bad_data`; nothing from the reply shown | T-FLT-04, T-MAP-01 | Pass: 502 `bad_data`, no figure. Fail: any figure from the reply |
| T-02 | E3 | **Tampering**: the same row returned twice makes a figure count twice | De-duplication by table key in `reports-connector.ts` | T-FLT-05 | Pass: figure equals answer key with `duplicate` on. Fail: figure +1 |
| T-03 | E7 | **Tampering**: a user renames, changes or deletes another user's personal view | Owner-only rule (RS-21) and F-006 `edit`/`delete` with grant `personal-view`; `If-Match` | T-PV-02 | Pass: 404 one body, store unchanged. Fail: change applied |
| T-04 | E1, E2 | **Tampering**: a client sets `scope`, `sensitivity` or owner on a personal view to widen who sees it | Backend sets `scope: hub-wide`, `sensitivity: general`, owner = caller; the create schema has no such field (`additionalProperties: false`) | T-PV-01, T-CTR-02 | Pass: 400 on an extra field; stored row owned by the caller. Fail: client value stored |
| T-05 | E9 | **Tampering**: a seed written or edited by hand, or built from another pack version | SB-RPT-01 to SB-RPT-07; RPT-12 refuses a seed of another pack version | T-SEED-01, T-MCK-05 | Pass: build or start fails. Fail: seed accepted |
| R-01 | E8 | **Repudiation**: a view, drill-through, export or board pack with no log entry, or an export without its record ids | One entry per request, `alwaysLogged` (CR-F027-03); export entry with action `export`, format, filters and every counted record id; F-006 fail closed (`log_unavailable`) | T-LOG-01, T-LOG-02 | Pass: exactly one entry per request with the §9 keys; no reply when the log is down. Fail: 0 or 2 entries, missing ids, reply without entry |
| R-02 | E2 | **Repudiation**: a refused dashboard, export or board-pack request not logged | `logRefusal` before the 403 | T-VIEW-02, T-EXP-02 | Pass: one refusal entry and an `access.denied` event per refusal. Fail: none |
| I-01 | E2, E4 | **Information disclosure**: the reporting service returns a row the viewer may not see (a wrong row rule; a workspace member, admin or contributor bypassing row-level security) | Hub second check of every row on the record's current scope, level and state, re-read as the viewer on every request (data-model §4.3), with F-006 `canSee`, class and state (`row-check.ts`, DEC-F027-08); sandbox checklist: viewers hold only Viewer in the workspace **[Confirm]** (DEC-F027-07) | T-RF-01, T-RF-03; T-SBX-01 (by a person) | Pass: 0 rows outside the viewer's scope or clearance in any reply; mismatch recorded as `access.mismatch`. Fail: one such row |
| I-02 | E2, E3, E4 | **Disclosure** of a `restricted` row | Not given by any row rule (RPT-03); dropped by `row-check.ts`; never counted (FR-012) | T-RF-02 | Pass: 0 restricted rows received for every fixed viewer, the restricted plants included. Fail: any |
| I-03 | E2, E6 | **Disclosure** of a hidden field or a planted opinion marker in a view, drill-through, export or pack | No hidden field in any dataset table (`data-model.md` §3); SB-RPT-03 build check; `FILTER-014` plant | T-HID-01, T-SEED-01 | Pass: 0 hidden values and 0 opinion markers in any output and in the mock's received fields. Fail: any |
| I-04 | E2, E3 | **Disclosure** of a person's name or responsible-person id to SYS-008 or in a report | Report rows carry `general` columns only; names and "Me" from the hub's reads as the viewer (ADR-F027-05, DEC-F027-05); `filterDataClasses` on every send | T-DCF-01, T-HID-01 | Pass: every field sent and received is `general`; no person name in any reply or file. Fail: any `general-personal` or `public` field |
| I-05 | E2 | **Disclosure** through a figure, filter choice or empty state that tells a hidden record exists | Filter choices from counted rows only (§2.4); hidden = unknown (empty result, same status); restricted sentence identical for every viewer (FR-049) | T-FILT-03, T-CAN-01, T-RF-02 | Pass: replies for a hidden id and a random id are byte-identical; choices hold only visible values. Fail: any difference |
| I-06 | E2 | **Disclosure** across requests or after a scope move (a kept reply) | No cache or store of rows; each request decided and read again; `Idempotency-Key` only refuses a double press (P7) | T-NOC-01 | Pass: a mover's next view holds nothing from the old scope. Fail: any old-scope row |
| I-07 | E2 | **Disclosure** of draft, archived or soft-deleted interactions (still returned by id by the store) | `row-check.ts` drops them; SB-RPT-02 | T-REM-01 | Pass: 0 counted for any viewer, the owner included. Fail: any |
| I-08 | E6 | **Disclosure**: an export holds more than the screen, or carries no or a wrong marking | One content model (`export-content.ts`) from the same `DashboardView`; marking = highest sensitivity of the counted rows; "SIMULATED DATA" footer in simulated and sandbox mode (FR-018) | T-EXP-01, T-EXP-03 | Pass: file figures equal the screen's; marking present on every page, sheet and slide. Fail: extra figure, missing or lower marking |
| I-09 | E7 | **Disclosure**: another user (hub administrator included) lists, opens or learns of a personal view | Owner-only rule; business roles only; one 404 for missing, archived and another's | T-PV-02 | Pass: 0 views of others listed; identical 404 bodies. Fail: any |
| I-10 | E7 | **Disclosure**: a saved filter value names a record the owner may no longer open | `readOne` as the owner on reopen; value removed; only `someValuesUnavailable` (FR-023) | T-PV-03 | Pass: value absent and not named; flag true. Fail: value or its name shown |
| I-11 | E8, E3 | **Disclosure** in logs and diagnostics (row content, filter value names, tokens, vendor error text) | Payload-free diagnostics; log entries hold ids and counts only; `VendorError.message` classed `restricted`, never logged | T-LOG-01, T-DCF-01 | Pass: no text field of any row, no token, no vendor message in logs. Fail: any |
| I-12 | E2 | **Disclosure** of the restricted count to the viewer | `leftOut` written to the log only (§4.6); not in any reply or file | T-RF-02, T-LOG-01 | Pass: `leftOut` in the log; absent from every reply and file. Fail: shown |
| D-01 | E3, E4 | **Denial of service**: the reporting service slow, throttled or down blocks the hub | Attempt 4,000 ms, budget 9,000 ms, one retry, Retry-After, breaker 5 / 30,000 ms, per-user limit (DEC-F027-06); other screens independent | T-FLT-01 to T-FLT-07 | Pass: each fault ends in one plain message within the budget; other screens work. Fail: hang, partial view, other screen broken |
| D-02 | E2 | **DoS** by huge replies or many organisations | `CON10_MAX_ROWS` 100,000 and `CON10_MAX_REPLY_BYTES` 50,000,000 → `bad_data`; a per-user limiter refusal does not open the shared breaker; "Me" ≤ 10,000 ids; drill page ≤ 100; export ≤ 20 MB | T-FLT-04, T-FLT-07, T-FLT-08, T-EXP-01 | Pass: refusal with the plain message. Fail: memory exhaustion or a cut reply shown as whole |
| D-03 | E1 | **DoS** of the browser by a personal-view chart over a very long list | Chart only up to 1,000 rows; more → "Too many rows to chart" (DEC-F027-13) | T-PV-04 | Pass: no chart past 1,000 rows. Fail: partial chart |
| E-01 | E2 | **Elevation**: a role that opens no dashboard (hub administrator, compliance reviewer, support administrator, board report reader, no role) reads a view by direct link | `dashboard-views.ts` before any read; 403 logged | T-VIEW-02 | Pass: 403 for V7 to V10 on every dashboard route, 0 CON-10 calls. Fail: any read |
| E-02 | E2 | **Elevation**: an engager exports or a non-board viewer produces the board pack by direct call | `export-right.ts` from `ROLE_RIGHTS` export grant `{business, any}`; board pack needs the `board` view too | T-EXP-02, T-PACK-01 | Pass: 403 logged for V3 and for V1/V2 on the pack. Fail: a file |
| E-03 | E2 | **Elevation**: a view the user's roles do not open (engager asking for `executive`) | View checked per request (FR-001) | T-VIEW-01 | Pass: 403. Fail: 200 |
| E-04 | E3 | **Elevation**: connector set to `live`, or to sandbox without recorded region and permission | `selectConnectorMode` refuses live; `settings.ts` refuses sandbox naming each unmet condition (FR-034, FR-037) | T-MODE-02, T-MODE-03 | Pass: start refused with the reason. Fail: connector built |
| E-05 | E5 | **Elevation**: mock code or mock credential reaches product or client deployment | Separate folders; dependency rule `product-code-never-imports-mocks`; deployment inventory excludes `mocks/`; `CON10_MOCK_RUN_CREDENTIAL` refused in sandbox | T-MCK-08, T-MODE-03 | Pass: mock absent from the inventory; no import. Fail: present |

### Export files (E6)

| ID | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|
| X-01 | **Formula injection**: a subject or title beginning `=`, `+`, `-` or `@` becomes a live formula in Excel | Cells written as inline strings, never formulas; such values prefixed with `'`; XML text escaped | T-EXP-05 | Pass: the opened workbook holds no formula; seeded hard-case titles appear as text. Fail: any `<f>` element or evaluated cell |
| X-02 | **Malformed file**: broken XML or zip opens with repair or carries active content | Writer emits only the fixed part set (no macros, no external links, no embedded objects); every part well-formed | T-EXP-01 | Pass: each file passes the OOXML structure check and holds no `vbaProject`, external relationship or OLE part. Fail: any |
| X-03 | **Unmarked file leaves the hub** | Marking in header, footer and `srih.sensitivity` property; `X-Srih-Sensitivity` header | T-EXP-03 | Pass: marking on every page, sheet, slide. Fail: one missing |
| X-04 | **File sent to someone else** | Streamed to the caller only; no mail or Teams call (FR-019) | T-EXP-04 | Pass: 0 outbound items in every mock after a full run. Fail: any |

## LINDDUN (new data flows)

| Flow | Linkability | Identifiability | Non-repudiation | Detectability | Disclosure | Unawareness | Non-compliance | Control and test |
|---|---|---|---|---|---|---|---|---|
| F1 Report rows SYS-008 → CON-10 → BFF | Rows link records by id only (no person id) | No name or owner id carried (ADR-F027-05) | — | Row counts per viewer not exposed beyond their own view | Hub second check; restricted never | — | SYS-008 approved classes only (`general`) | T-DCF-01, T-RF-01, T-RF-02 |
| F2 Names, "Me" ids, restricted count BFF ↔ CON-08 | Read as the viewer only | Names shown only for organisations, roles, topics; no person name | — | `leftOut` never shown (I-12) | As the viewer | — | — | T-HID-01, T-LOG-01 |
| F3 Export file / board pack → user | File holds record titles and counts; no person name | No person named (G2 carry-in 1) | Logged with ids (R-01) | — | Marked; streamed only to caller | The marking and the restricted sentence tell the reader | DC handling by class | T-EXP-01, T-EXP-03, T-LOG-02 |
| F4 Personal view (owner id, list, filters) BFF ↔ CON-08 | Filter values are ids only | Owner id held (`general-personal`), owner-only | — | Others cannot learn a view exists (I-09) | Owner-only | User sees their own views | Minimal: name, filters, chart column | T-PV-02, T-PV-03 |
| F5 Log entries BFF → access log, outbox, SYS-011 | Ids of ring-fenced and exported records | Acting user (`security` class) | Supports accountability | Compliance reviewers only | No content, no filter names | — | DC `security`: monitoring tool only | T-LOG-01, T-LOG-02 |

## Residual risks for the security lead

- Real row-level security, workspace-role bypass and the on-behalf-of exchange are proved on the mock only until sandbox
  (T-SBX-00, T-SBX-01, T-OBO-01; DEC-F027-07, OI-01).
- Counts of changed content lag the store until the next refresh (DEC-F027-21). Access does not lag: the hub re-reads
  each row's record as the viewer on every request (data-model §4.3), so a record raised in level or moved to a scope
  the viewer lacks adds nothing and leaves no title (T-RF-03).
- Ring-fenced-scope rows at General or Sensitive are carried as `general` (DEC-F027-19, open for the compliance owner).
- An export file, once downloaded, is outside the hub's control; only its marking travels with it (OI-F027-02).

**Boundary coverage**: B1 (S-02, T-04, E-01 to E-03, X-01 to X-04), B2 (S-01, S-03, T-01, T-02, I-01 to I-04, D-01, D-02,
E-04), B3 (I-05, I-06, I-09, I-10, T-03, F2, F4), B4 (R-01, R-02, I-11, I-12, F5), B5 (S-04, T-05, E-05). Every boundary has
at least one spoofing or elevation, one disclosure and one test.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/spec.md` | G2-approved | `6d58e4875387` |
| `specs/027-dashboards-and-role-based/plan.md` | this stage | `d8504a96f8a3` |
| `specs/027-dashboards-and-role-based/data-model.md` | this stage | `1c96fae324a5` |
| `specs/027-dashboards-and-role-based/contracts/reports-port.md` | 1.0.0 | `f38fcf47250a` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `specs/023-risk-and-escalation-register/threat-model.md` (shape only) | F-023 | not hashed |
