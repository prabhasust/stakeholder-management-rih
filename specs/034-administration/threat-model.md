# Threat model (D04): Administration (F-034)

**Ready for review (G3).** A draft for the security lead. It covers:
- STRIDE per element;
- LINDDUN for the new usage flow;
- the connector and mock cases.

It builds on F-006's model (access decision, log, events) and F-014's (reference doors). Their rows still hold and are not repeated. Each threat has a control and a test; pass and fail criteria are in `test-strategy.md`. Elements and flows are those of `docs/architecture/architecture.md` §15.

## Elements and trust boundaries

**Elements:**
- P1: admin area and access-report page (browser)
- P2: F-034 doors (`admin-bff.openapi.yaml`)
- P3: F-014 reference doors, extended (CR-06)
- P4: settings catalogue
- P5: totals counter (service identity, count-only)
- P6: usage marks (`/api/me` and the directory pick-up as service identity)
- P7: change log values and `admin.action` (CR-02, CR-05)
- P8: migration script (prepare, count-only check, archive)
- P9: generator extension and answer key
- P10: simulated elevation start (CR-08)
- P11: register list filter (CR-13) and record views with `referenceNames` (CR-15)
- P12: records mock seeding (CR-14; simulated only)

**Boundaries:**
- B1: browser → BFF (F-004 token; per-client limit; unchanged).
- B3: BFF → CON-08 → records store. As the user for reads and writes. As the **service identity** for count-only queries and usage marks: new uses, listed in the plan's P6 row.
- B7 (new): the person running the migration in a sandbox or client environment.

## Security threats (STRIDE)

| ID | Element | Threat | Likelihood | Impact | Control | Test | Owner |
|---|---|---|---|---|---|---|---|
| S-34-01 | P2, P3, B1 | A non-administrator changes a value or setting by calling the door directly | Medium | High | F-006 decision on every request (configuration edit; totals create); no role name in code; 403 logged with `access.denied` | T-AACC-01 | Security lead |
| S-34-02 | P2 | A repeated Idempotency-Key replays an allowed reply to a caller who has lost the role | Low | Medium | Decide before replay (constitution P7; F-006's `refusalBeforeSettingsReplay`) | T-AACC-05 | Security lead |
| T-34-01 | P2 | The administrator changes an access setting through the admin settings door, bypassing F-006's self-grant, owning-team and impact checks | Medium | High | Access keys are never in the catalogue (catalogue test); the door refuses them with 403 for every caller before any store call; F-006's door unchanged | T-AACC-04 | Security lead |
| T-34-02 | P3 | A value is deleted, breaking history on every record that carries it | Low | High | No delete method; the port has no delete; mock RS-20 refuses `DELETE` on reference tables; the real store's role grants no delete (DEC-F005-02's solution) | T-ARET-05 | Architect |
| T-34-03 | P3 | A parent cycle makes lists unreadable (infinite walk) | Low | Medium | Own-ancestor check; the walk stops at 50 steps and refuses | T-AREF-06 | Tech lead |
| T-34-04 | P3 | The last active value of a list or side is retired, so new links cannot be saved (FS-DM-01) | Low | Medium | Last-active rule (FR-007) | T-ARET-06 | Tech lead |
| T-34-05 | P8, B7 | The migration loses or mis-maps a scale value (for example Cooling read as Steady) | Low | High | Map by position against a fixed code list; refuse unless the count is exact; never write a business record; compare per-code counts before and after; count-only check before anything is archived; idempotent | T-AMIG-01, T-AMIG-02 | Architect |
| T-34-06 | P9 | Test data written by hand, or a name from the baseline (FS §11 names a person), reaches a fixture | Low | High | Generator only; name screening; the fixed target text has no name | T-APAK-03 | Synthetic-data owner |
| R-34-01 | P7 | A change leaves no trace, or the old name is lost | Low | High | Log before store ("no entry, no action"); `oldValue`/`newValue`; one `admin.action` | T-ALOG-01, T-ALOG-02 | Security lead |
| R-34-02 | P7 | A failed event send undoes or blocks the change | Low | Medium | The entry is the record; the send is after it and never undoes it (F-006 FR-034) | T-ALOG-01 | Security lead |
| I-34-01 | P2, P5 | Usage or measure replies reveal a restricted record, a person or an id | Medium | High | Count-only queries return a number only; reply schemas have no such property; reply sweep | T-AACC-03, T-AUSE-04 | Security lead |
| I-34-02 | P5 | Small totals let the administrator infer that a restricted record exists (for example 1 capture in a week) | Medium | Low | Whole-hub totals only, no split (FR-020); no filter but the week; the same exposure F-006's impact preview accepted; residual R-34-01 for the compliance owner | T-AUSE-04 (no split property; a filter parameter refused) | Compliance owner |
| I-34-03 | P7 | The log's new value fields carry a business-record value | Low | High | The writer refuses them outside `configuration` and `totals` tables and for access keys | T-ALOG-04 | Security lead |
| I-34-04 | P6 | A user token reads per-user usage marks | Low | Medium | Table unclassed (fail closed); mock RS-23; no door returns it | T-AUSE-09 | Security lead |
| I-34-05 | P1 | The access-report page shows report entries to a user other than the compliance reviewer | Low | High | F-008's door decides (compliance reviewer only); the page has no data of its own; nav item for that role only | T-AREP-04 | Security lead |
| I-34-06 | P4 | The `setting_unreadable` diagnostic logs a setting's value | Low | Low | Key and reason only | T-ASET-09 | Tech lead |
| D-34-01 | P5 | Usage and measure pages issue many counts and slow the store | Low | Medium | 12 counts a page at most, each `$count`; the per-client limit | T-ASPD-01 | Tech lead |
| D-34-02 | P6 | The usage mark on every `/api/me` floods the store, or a store outage blocks sign-in | Low | Medium | At most two creates per user per week per process; a failure never changes the reply | T-AUSE-06 | Tech lead |
| T-34-09 | P12 | The new seeding rule moves other tables' dates or times, so existing tests pass or fail for the wrong reason | Low | Medium | The week rule applies to three usage tables only; a row without `createdon` behaves as before; mock only, never sandbox or live | T-ACLK-01 | Tech lead |
| T-34-07 | P6 | A usage mark is changed or removed, altering N or M | Low | Low | Create only; the store refuses update and delete (RS-23; real role grants create and count only) | T-AUSE-09 | Security lead |
| I-34-07 | P3 | A user who is not the administrator reads retired values through `includeRetired=true` | Medium | Low | `configuration` edit required; 403 logged | T-AREF-08 | Security lead |
| I-34-08 | P11 | `referenceNames` reveals the value of a masked field (for example sentiment) | Low | High | An entry only for a field asked for and not masked | T-AREF-03 | Security lead |
| I-34-09 | P11 | `retiredRolesSeen` reveals a role held on an interaction the user may not open | Low | High | Worked out only from the links and interactions already read as the user | T-AREF-12 | Security lead |
| I-34-10 | P8 | The migration check reads record content with the service identity | Low | High | `$count` only; the report holds field names and numbers | T-AMIG-01 | Security lead |
| D-34-03 | P3 | A large reorder body or change set slows the store | Low | Low | Administrator only; at most 200 values; a 24,000-character body limit on that route only | T-AREF-14 | Tech lead |
| T-34-08 | P4, P7 | Control characters or an over-long value break the log or the screen | Low | Medium | Length limits that fit the columns; control characters refused | T-ALOG-05 | Tech lead |
| E-34-01 | P5 | The count-only service identity is used to read record content | Low | High | The port exposes `$count` only, allowed tables only; the `ServiceCallContext` mark refuses user operations (Observed `isServiceCallContext`) | T-ACTR-04 | Security lead |
| E-34-02 | P10 | The simulated elevation seed reaches sandbox or live | Low | High | Loaded only when the mode is simulated; LS-01 refusals unchanged | T-AREP-08 | Security lead |

## Privacy threats (LINDDUN) for the new flows

| ID | Flow | Threat | Control | Test | Owner |
|---|---|---|---|---|---|
| L-34-01 | `/api/me` → usage mark | Linkability, detectability: a record of who opened the hub each week is monitoring of staff use | Week, user and mark kind only; no time, page or device field; used only for N and M (FR-022); unreadable by any user token | T-AUSE-06, T-AUSE-09 | Compliance owner |
| L-34-02 | Usage marks kept | Non-compliance: kept longer than the purpose needs | DEC-F034-07: retention for the compliance owner before any sandbox run; not claimed satisfied | **Named gap:** no test until DEC-F034-07 sets a period. The test that rows older than the period are removed is written in the task that builds the rule | Compliance owner |
| L-34-03 | Usage report | Identifying a person from "N of M" in a small pilot (for example 1 of 2 inactive) | No names, no split, the week only. Residual risk: in a very small pilot the administrator may guess who. Stated in D12 for the compliance owner | T-AUSE-03 | Compliance owner |
| L-34-04 | Manual result "who checked" | Disclosure of a person's name | Typed by the administrator, visible to the administrator and in the log to the compliance reviewer only; invented in the pack | T-APAK-03 | Compliance owner |

## Residual risks

- **R-34-01:** small whole-hub counts can hint that a record exists (I-34-02).
- **R-34-02:** "N of M" in a tiny pilot (L-34-03).
- Both are **open** (plan feedback 1 leaves them to the owner); only the compliance owner accepts them (D12, D14; `checklists/open-items.md`).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `specs/006-access-model/threat-model.md` (rows reused) | merged | `25a6caf70b9c` |
| `connectors/record-store/port.ts` (observed only) | merged | `4b6aa100b2dc` |
