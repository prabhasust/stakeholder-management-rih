# Threat model (D04): F-051

**Ready for review.** Drafted for the security lead, who decides. It uses STRIDE for security and LINDDUN for privacy. It builds on F-050's model (`specs/050-design-system-and-modern/threat-model.md`, T-01 to T-16); those threats stay in force for the F-050 parts F-051 reuses. The threats of the moved-out families (feed, drawer, command bar) went with them (`review/moved-out.md`).

## Elements

| Id | Element | Trust boundary |
|---|---|---|
| E1 | Home card registry and header control registry | In browser; each registration calls its own door across B1 (browser ↔ backend) |
| E2 | Count read (`GET /api/v1/register/summary/by-organisation-type`) and the two donut charts | B1, then B2 backend ↔ CON-08 (existing) |
| E3 | Sidebar, header, user menu, product mark, SIMULATED DATA tag, sign-in card | In browser; profile `shell` block from web settings |
| E4 | Theme tokens and the second-brand profile | Build time and web settings |
| E5 | Pack generator, answer key, style-guide sample | Developer workstation and CI; never served as hub data |
| E6 | Session mark `srih.navGroups` | Browser session storage |

## STRIDE

Each threat has a control and a test with a pass and a fail criterion.

| Id | Element | Category | Threat | Control | Test: pass / fail |
|---|---|---|---|---|---|
| T-51-01 | E2 | Information disclosure | The count read counts records the user may not open | Runs as the signed-in user through CON-08; same access rule and probe as `listStakeholders`; archived left out; the reply holds counts and type names only (ADR-F051-03) | TS-09, TS-20: counts equal `FAM-ORGTYPE-1` for each profile, ring-fencing grant and refusal / any count above the user's visible total |
| T-51-02 | E1 | Information disclosure | A Home card shows a record the user may not open, or its refusal text hints that the record exists | Home draws only what the registering door returned to this user. A refused read (403 or 404) draws nothing and no text; the row shows its empty state (ADR-F051-01) | TS-08: card shown to an allowed user, nothing and no text for a refused one, identical DOM for 403 and 404 / any text for a refused card |
| T-51-03 | E1 | Tampering | A registration injects markup or a foreign link into Home or the header | `HomeCardItem.href` must be a same-origin path, refused otherwise. Titles render as text. Registration is code in the bundle, not data | TS-08: an `https://` or `javascript:` href is dropped; markup title shown as text / accepted |
| T-51-04 | E1 | Spoofing (of trust facts) | A registering feature writes its own `trust` (for example "checked by a person") that the door did not return | `trust` is the reply's `TrustFacts` as returned; an item without it is dropped; the registry accepts no trust field built in browser code (ADR-F050-02, ADR-F051-01) | TS-08: the drawn strip equals the reply; an item without `trust` is not drawn / strip differs from the reply |
| T-51-05 | E2 | Information disclosure (existence) | A count, a total or a legend reveals that records the user may not open exist | Counts cover only records the user may open; a user who may open none gets 0 and the same empty sentence for every reason; the 403 for no register role shows the same empty state, with no text | TS-09: totals equal the answer key for each profile including `FAM-ORGTYPE-NONE` / any difference |
| T-51-06 | E2 | Denial of service | Many Home loads, or a large store, flood the backend through the count read | One request per Home visit for both charts; the backend rate limit (429 with `Retry-After`) is unchanged; no automatic retry; the counting cap (DEC-F051-14) answers 503 rather than walking without bound | TS-09: request count per visit, 429 and 503 cases / more than one request, unbounded walk |
| T-51-07 | E2 | Repudiation | A restricted record is counted with no trace | The count runs through the F-006 read sequence; access logging and fail-closed `log_unavailable` as the list door does | TS-20: log behaviour as the list door; 503 with nothing shown on log failure / missing entry |
| T-51-08 | E2 | Elevation of privilege | A user without the register role reads counts | The door answers 403 `not_allowed` before any count; Home shows the empty state and no text | TS-09: 403 for `no-register` / any count returned |
| T-51-09 | E3 | Spoofing | The product mark or app name imitates a real organisation, or the theme copies another product | The mark is drawn from tokens and the first letter of the profile's app name; profile values are placeholders checked by F-010's loader; FR-027 design review and banned-pattern scan | TS-05, TS-19 / a logo file, a real name or real colours |
| T-51-10 | E3 | Spoofing (of mode) | The quiet SIMULATED DATA tag becomes hard to see, so a person takes simulated data for real | The tag stays on every page in simulated mode; it is small, not invisible: contrast pair ≥ 4.5:1 in all sets, in the DOM with its accessible name, placed above the title | TS-05, TS-03, TS-15: tag present and visible on every route in the list / tag missing, hidden or below contrast |
| T-51-11 | E5 | Information disclosure | The answer key ships in the bundle or a mock seed | Never imported by the web app; build scan of `dist` and seeds (F-050 T-08) | TS-20: 0 answer-key values / any |
| T-51-12 | E5 | Tampering (data safety) | New invented text names a real person or place | Cast only; new text under WVR-002, logged and screened (F-050 T-09) | TS-21: screening passes and log present / failure |
| T-51-13 | E6 | Information disclosure | `srih.navGroups` holds personal data or survives sign-out | Only catalogue group keys are kept (others are dropped on read); listed in `SESSION_MARK_KEYS`; cleared at sign-out | TS-05 / any other value, kept after sign-out |
| T-51-14 | E4 | Tampering (supply chain) | A font, icon or UI package is added for the theme | No new dependency (plan); the outline icons are inline paths; `package.json` diff check; 0 font requests | TS-02, TS-18 / any new package or font request |
| T-51-15 | E4 | Tampering | A profile overrides a component token or injects a style value to hide or restyle the tag, the lock or a refusal | Only semantic colour tokens and the three F-010 non-colour tokens may be overridden (F-050 loader); the contrast report runs under the second brand | `npm run tokens:contrast -- --profile …second-brand.json`, TS-05 / an overridden component token accepted, failing pair |
| T-51-16 | E1 | Elevation of privilege (apparent) | A header control or tile is shown for a feature or role that does not exist | Registration only; absent, never disabled (C-6); tiles by allowed keys and registered pages | TS-05, TS-08 / a control or tile shown unregistered |

## LINDDUN (new data flows: count read, Home card display)

| Id | Category | Threat | Control | Test |
|---|---|---|---|---|
| P-51-01 | Detectability | Home or the charts reveal that a hidden record exists | Nothing drawn for a refused card; counts over visible records only; one empty sentence | TS-08, TS-09 |
| P-51-02 | Identifiability | A small group (one record) in a chart points to one person | Counts are by organisation type and name no record; the user may already open every record counted; groups beyond 8 are summed as "Other types" | TS-09 |
| P-51-03 | Linkability | Home cards from different features link a person to several matters | Each card shows only what its own door returned for this user; Home keeps no data and builds no profile | TS-08 |
| P-51-04 | Non-compliance | Counts or the risk grid are read as a score of a person | Counts are about organisations and risks, never a person; FR-027 scan finds 0 scores of a person; REG-004 not engaged (`privacy-assessment.md`) | TS-19 |

## Residual risks for the security lead

- Mock access rules are an early warning, not proof. Evidence for the count read's access rule comes from the real services in sandbox mode (person-run).
- The registries trust bundle code. A malicious feature in the bundle is out of scope; code review (G5) is the control.
- The count read walks pages (DEC-F051-14, decided): one Home visit can cost up to 50 store reads per kind and write an access-log entry per page that holds a logged record. The cap and the rate limit bound it.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
| `specs/050-design-system-and-modern/threat-model.md` | F-050 | `9598136b4228` |
