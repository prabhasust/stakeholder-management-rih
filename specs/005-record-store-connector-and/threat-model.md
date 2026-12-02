# Threat model — F-005 (D04)

**Status**: Ready for review (G3). Draft for the security lead (GTE-SEC-03). Test IDs are defined in test-strategy.md with their pass and fail criteria.

## Scope and data flows

Elements: E1 BFF records gateway; E2 CON-08 connector; E3 record store SYS-006 (sandbox, and later live); E4 records mock; E5 F-002 mock framework (tokens, run state); E6 pack generator, seeds and answer key; E7 contract file.

Flows: F1 web app → E1 (request id; no screen in F-005); F2 E1 → E2 (user token, request context, canonical fields); F3 E2 → E3/E4 over HTTPS (delegated token, filtered fields, request id); F4 E3/E4 → E2 (rows the user may see, secured columns null); F5 E6 → E4 (seed at run start); F6 E6 → tests (answer key).

Trust boundaries: TB1 between E2 and E3/E4 (network); TB2 F-002 mock-control (loopback); TB3 answer key kept out of E4 and the hub.

## Security threats (STRIDE per element)

| ID | Element | Threat | Likelihood | Impact | Control | Test / evidence (pass ⇢ fail) | Owner |
|---|---|---|---|---|---|---|---|
| S-01 | E2 | Spoofing: a call made with a service identity sees every row | Medium | High | Port refuses `kind: "service"` (FR-001); MS-18 | T-ID-01: `forbidden`, nothing sent ⇢ any request sent | Security lead |
| S-02 | E4 | Spoofing: a real token accepted by the mock, or a mock token reused across runs | Low | High | Mock-prefix, run-bound tokens; JWT-shaped tokens refused (SIM-M365-04) | T-MCK-04: 401, no state change ⇢ accepted | Tech lead |
| S-03 | F3 | Tampering / disclosure in transit | Low | High | HTTPS, TLS ≥ 1.2; `http://` refused | T-TLS-01, T-TLS-02: refused ⇢ accepted | Security lead |
| S-04 | E3/E4 | Tampering: a change overwrites another silently | Medium | Medium | `If-Match` version (RS-11) | T-CON-01: `conflict`, first stays ⇢ overwritten | Architect |
| S-05 | E2 | Tampering: retried create saves twice | Medium | Medium | Connector-made id + `If-None-Match` (R-06) | T-FLT-01, T-FLT-02: one row ⇢ two | Architect |
| S-06 | E3/E4 | Repudiation: who changed a record is unknown | Low | Medium | Audit on every table; `readChangeHistory` (FR-028) | T-ARC-01: three entries with user ⇢ fewer | Compliance owner |
| S-07 | E3/E4 | Information disclosure: hidden record reached by id, list, search, change feed, change history or count | Medium | High | One rule on every route (RS-09); same 404 for hidden and missing, including the change history | T-ACC-01, T-ACC-02, T-ACC-05, T-ACC-06, T-OPS-04: no field, no entry and no count by any route ⇢ any field, entry or count | Compliance owner |
| S-08 | E3/E4 | Disclosure: link or child more visible than its parent at creation | Medium | High | RS-02, RS-03, Q8 | T-SCP-02 to T-SCP-05 ⇢ visible to an unentitled user | Compliance owner |
| S-18 | E2/E3/E4 | Disclosure and tampering: a parent's scope or sensitivity is tightened (or a record's loosened) after creation, leaving a child, link or the record itself more visible than intended | Medium | High | RS-13: any change of scope or sensitivity after creation is refused; the connector refuses before sending and the store refuses it from any other writer (DEC-F005-06 option B). Who may change them is F-006 | T-SCP-06 (store), T-SCP-07 (connector): `bad_data` naming the field, values unchanged, a user who lost sight of the parent still cannot read the child ⇢ any change accepted or any child readable | Compliance owner |
| S-09 | E3/E4 | Disclosure: opinion text matched by search for a user without the profile | Medium | High | Secured columns not searched (RS-10) | T-ACC-03: nothing found ⇢ found | Compliance owner |
| S-10 | E2 | Disclosure: payload or token in logs | Low | High | F-002 payload-free diagnostics; token never logged | T-MCK-06 and a log scan in T-RID-01: no value or token ⇢ any | Security lead |
| S-11 | E2 | Disclosure: a field sent with a class the target may not receive | Low | Medium | F-002 data-class filter before sending (CF-09) | T-DCF-01: prohibited absent ⇢ received | Compliance owner |
| S-12 | E2 | Denial of service: retry storms on a struggling store | Medium | Medium | Back-off with jitter, `Retry-After`, circuit breaker, per-user limiter | T-FLT-01, T-FLT-03: no retry before `Retry-After`; no call while open ⇢ otherwise | Architect |
| S-13 | E2 | Denial / integrity: malformed reply passed on | Low | Medium | Contract validation of every reply | T-FLT-04: `bad_data`, nothing passed on ⇢ content returned | Architect |
| S-14 | E4 | Elevation: mock shipped to a client and used as a back door | Low | High | Separate folder; layering rule; release check (GTE-INT-02) | T-SEC-01: no product import ⇢ import | Tech lead |
| S-15 | E2 | Elevation: live mode switched on outside a client | Low | High | `selectConnectorMode` refuses; hook guard on live setting (GTE-INT-01) | T-MODE-02: refused ⇢ accepted | Security lead |
| S-16 | E3 | Elevation: cross-record rules (RS-01 to RS-05, RS-07, RS-13) missing on the real store, so a writer bypasses them | Medium | High | ADR-001; DEC-F005-02 decided option A (a new backlog feature builds the real solution and plug-in before the first sandbox run); sandbox suite | Not provable in simulation; unmitigated until that feature exists and its sandbox suite passes | Architect |
| S-17 | E7 | Tampering: mock and connector drift from the contract | Medium | Medium | Both load one file (FR-007); contract tests | T-CTR-01 ⇢ different file | Architect |

## Privacy threats (LINDDUN per flow of personal or opinion data)

| ID | Flow | Threat | Control | Test / evidence (pass ⇢ fail) | Owner |
|---|---|---|---|---|---|
| L-01 | F3/F4 | Linking: links let a user build a picture of a restricted person through general interactions | Link takes the stricter sensitivity (RS-03) | T-SCP-04 ⇢ link found | Compliance owner |
| L-02 | F4 | Identifying: search display column reveals a hidden person's name | Search returns only visible records; display column only | T-ACC-01 search route ⇢ name returned | Compliance owner |
| L-03 | F3 | Non-repudiation (over-recording): audit records more than needed | Audit records action, user and time; diagnostics hold no values | T-ARC-01; log scan ⇢ values in diagnostics | Compliance owner |
| L-04 | F4 | Detecting: an error, a count or a change history tells a user a hidden record exists | Same 404 body for hidden and missing, for read by id and for change history; counts include visible records only | T-ACC-02, T-ACC-05, T-ACC-06 ⇢ different reply, an empty-list history, or a count that changes with hidden records |  Compliance owner |
| L-05 | F3/F4 | Data disclosure: opinion and assessment scores reach users without the profile | All `opinion` fields secured | T-ACC-03 ⇢ value returned | Compliance owner |
| L-06 | F2/F3 | Data disclosure: prohibited personal data stored on the Contact table | No field; undeclared columns refused; the connector cannot read or write the Contact table's prohibited-data columns (DEC-F005-04 decided); securing them in the real store is the Dataverse solution feature | T-DM-10 ⇢ stored | Compliance owner |
| L-07 | F5/F6 | Unawareness / non-compliance: synthetic people resemble real officials | F-003 name screening and markings; WVR-002 writing audit; manifest decision 5 | T-SEED-08; F-003 safety tests ⇢ unmarked or unscreened name | Compliance owner |
| L-08 | F6 | Data disclosure: answer key (ground truth about people) loaded into the mock | Mock reads seeds only | T-KEY-02 ⇢ opened | Tech lead |

## Connector and mock threats

- Mock early warning mistaken for proof (NFR-INT-11, CF-21): every simulated access result is labelled early warning; G6 evidence must come from sandbox (GTE-INT-06).
- Parity drift: the sandbox run (T-PAR-01, by a person) corrects the mock (CF-22).
- Unconfirmed vendor behaviour (DEC-F005-15): until a person confirms each fact against the vendor's documentation (before the first sandbox run), the contract may copy something the real service does differently. Each stays marked [Confirm] in connector-specification §11a.

## AI-specific threats

No AI runs in the hub, the connector or the mock. Build-time writing of synthetic seed content by the coding agent is under WVR-002 with the F-003 writing audit; the content is static, reviewed and marked. The data model holds AI Suggestion, AI Field Mode and Briefing Pack records but F-005 adds no behaviour that fills them, and `auto` mode is never set (manifest decision 1).

## Residual risk

| Risk | Why it remains | Accepted by |
|---|---|---|
| S-16 real-store rule enforcement | Depends on the Dataverse solution feature (DEC-F005-02, decided option A) | Architect at G3; closed by that feature's sandbox suite |
| Access evidence is simulated only | By design until sandbox | Compliance owner at G6 |
| Rate-limit headroom unknown | DEC-F005-05: the headroom test moved to F-036; F-005 unit-tests the limiter | F-036 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/security-standard.md` | Unversioned | `4b287bcff04c` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
