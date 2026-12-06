# Threat model (D04): F-051

**Ready for review.** Drafted for the security lead, who decides. It uses STRIDE for security and LINDDUN for privacy, with extra cases for AI labels. It builds on F-050's model (`specs/050-design-system-and-modern/threat-model.md`, T-01 to T-16). Those threats stay in force for the F-050 parts F-051 reuses.

## Elements

| Id | Element | Trust boundary |
|---|---|---|
| E1 | Feed family (card, composer, notes, preview text) in the browser | B1 browser ↔ backend (unchanged) |
| E2 | Quick-view drawer: reads through F-013 and F-014 doors as the user | B1, then B2 backend ↔ CON-08 (unchanged) |
| E3 | Command bar (pages, record actions, create) | B1 |
| E4 | Home card registry and header control registry | In browser; each registration calls its own door across B1 |
| E5 | Header, user menu, product mark, sign-in card | In browser; profile `shell` block from web settings |
| E6 | Pack generator, families answer key, style-guide sample | Developer workstation and CI; never served as hub data |
| E7 | Session mark `srih.navGroups` | Browser session storage |

## STRIDE

| Id | Element | Category | Threat | Control | Test: pass / fail |
|---|---|---|---|---|---|
| T-51-01 | E3 | Elevation of privilege (apparent) | The command bar offers a page, record action or create that the user may not use, or the user runs one anyway | Entries come only from allowed keys, `allowedActions` and MyAccess `actions`. `run()` is the button's, so the door decides again (FR-028; F-050 T-11) | TS-13: entries equal `FAM-CMD-*`; TS-20: forced call returns 403 / extra entry or call accepted |
| T-51-02 | E4 | Information disclosure | A Home card shows a record the user may not open | Home renders only what the registering feature's own door returns as the user. Home has no data path of its own (ADR-F051-01) | TS-08: test card shown to an allowed user, absent for a refused one (404) / shown to the refused user |
| T-51-03 | E4 | Tampering | A registration injects markup or a foreign link into Home or the header | `HomeCardItem.href` must be a same-origin path, refused otherwise. Titles render as text. Registration is code in the bundle, not data | TS-08: an `https://` or `javascript:` href is refused; markup title shown as text / accepted |
| T-51-04 | E1 | Tampering (injection) | User text in the composer, notes or summary is rendered as markup | React text only; source scan for `dangerouslySetInnerHTML` (C-2) | TS-12: `FAM-MARKUP-1` shown as characters; TS-20: 0 scan hits / markup rendered |
| T-51-05 | E1 | Information disclosure | A feed card, its preview or notification text shows a hidden field or an opinion about a named person | `feedPreviewText` uses only `typeWord`, `writer` and the summary. Masked fields are null and render "Hidden". Opinion fields are never preview inputs (F-050 T-15) | TS-12: `FAM-SENT-2` preview holds 0 hidden values / any |
| T-51-06 | E2 | Information disclosure | The drawer over-asks fields or shows a masked value | `?fields=` lists only the drawer's facts. Masked fields show "Hidden". Same door, same decision and log | TS-11: the requested field list equals the shown facts; TS-20 ring-fencing surfaces grant and refusal / extra field or value shown |
| T-51-07 | E2 | Information disclosure (existence) | The drawer tells that a hidden record exists | The door's single 404 body for missing, hidden and archived. The drawer shows the not-found words only | TS-20: identical bodies and words / any difference |
| T-51-08 | E2 | Repudiation | Restricted records opened in a drawer leave no trace | F-006 read sequence on the existing door: one access-log entry; fails closed with `log_unavailable` | TS-20: one entry per restricted drawer opening; 503 with nothing shown on log failure / missing entry |
| T-51-09 | E2, E4 | Denial of service | Many drawer openings or Home loads flood the backend | One request per drawer opening and one `load()` per Home visit. The backend rate limit is unchanged (429 with Retry-After); no automatic retry | TS-11, TS-08: request counts / more requests |
| T-51-10 | E5 | Spoofing | The product mark or app name imitates a real organisation | The mark is drawn from tokens and the first letter of the profile's app name. Profile values are placeholders and checked by F-010's loader. FR-027 design review | TS-05, TS-19 / a logo file, a real name or real colours |
| T-51-11 | E6 | Information disclosure | The families answer key ships in the bundle or a mock seed | Never imported by the web app; build scan of `dist` and seeds (F-050 T-08) | TS-20: 0 answer-key values / any |
| T-51-12 | E6 | Tampering (data safety) | New invented text names a real person or place | Cast only; new text under WVR-002, logged and screened (F-050 T-09) | TS-21: screening passes and log present / failure |
| T-51-13 | E7 | Information disclosure | `srih.navGroups` holds personal data or survives sign-out | Only catalogue group keys are kept (others are dropped on read); listed in `SESSION_MARK_KEYS`; cleared at sign-out | TS-07 / any other value, kept after sign-out |
| T-51-14 | E1 | Elevation of privilege (apparent) | The composer is shown to a role that may not write, or before its feature exists | The composer renders only when `enabled` and `roleAllows` (owning feature) are both true. The owning feature's door decides any save | TS-12 / composer shown |
| T-51-15 | E5 | Tampering (supply chain) | A font, icon or UI package is added for the refresh | No new dependency (plan); `package.json` diff check; 0 font requests | TS-02, TS-18 / any new package or font request |

## LINDDUN (new data flows: drawer read, feed display, Home card display)

| Id | Category | Threat | Control | Test |
|---|---|---|---|---|
| P-51-01 | Linkability | Feed cards across records show who met whom | Only records the user may open are shown (each feature's door); people chips name roles held in that interaction only (D2) | TS-12, TS-20 |
| P-51-02 | Identifiability | Initials avatars or names leak in previews to a user who may not open the person | Preview text from unmasked fields only; avatars from the reply as returned for the user | TS-12 |
| P-51-03 | Non-repudiation (for the subject) | Opinion about a person appears in a notification | `feedPreviewText` excludes sentiment, stakeholder views, notes and comments | TS-12 |
| P-51-04 | Detectability | The drawer or Home reveals that a hidden record exists | One 404 body; Home shows only what the door returned | TS-08, TS-20 |
| P-51-05 | Disclosure of information | Sentiment shown by colour or emoji only, so it is read at a glance across a room | An icon and a word; "Hidden" when masked; no emoji control | TS-12, TS-19 |
| P-51-06 | Unawareness | The author writes unprofessional assessments about people | BRU-14 reminder in the composer (Q4) | TS-12 |
| P-51-07 | Non-compliance | AI-suggested captured items look confirmed | AI label until a person confirms (baseline decision 1; NFR-AI-06) | TS-12 |

## Residual risks for the security lead

- Mock access rules are an early warning, not proof. Evidence for drawer and feed access comes from the real services in sandbox mode (person-run).
- The registries trust bundle code. A malicious feature in the bundle is out of scope; code review (G5) is the control.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
| `specs/050-design-system-and-modern/threat-model.md` | F-050 | `9598136b4228` |
