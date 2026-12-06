# Threat model (D04): Design system and modern UI theme (F-050)

**Status**: Draft for the security lead (G3). STRIDE per element, LINDDUN for the new data flows. Each threat has a
control and a test with its pass and fail criterion (`test-strategy.md`).

## Elements and flows

- **E1** Web app themed screens and primitives (browser). **E2** Hover preview card (browser → backend `view=card`).
- **E3** Trust facts builder `services/bff/src/records/trust-facts.ts` (backend). **E4** Profile settings
  (`trustStrip`, token overrides). **E5** Style guide page and sample chunk (browser). **E6** Pack generator, sample and
  answer key (build time). **E7** Command bar (browser). **E8** Density mark (browser storage).
- New flows: **F1** preview card read (E2 → B1 → F-014 door → CON-08 as the user); **F2** trust facts in every record
  reply (E3 → B1); **F3** style-guide sample load (E5, same origin, static).

## Security threats (STRIDE)

| Id | Element | STRIDE | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|---|
| T-01 | E4 | Tampering | A profile token override carries CSS (`url()`, `;`, `}`) into the page | Overrides only for overridable tokens, hex only for colours (schema 1.4.0 and `isSafeTokenValue`, set by `style.setProperty`); F-010 T-08 extended to the new tokens | TS-01, TS-02: bad overrides refused, 0 unsafe values set / any accepted |
| T-02 | E3, F2 | Information disclosure | The ring-fence code reaches the browser and the user sees "scope" (FS §9.6) | Phrase resolved on the server; `trustStrip` top-level and backend-only, never in the web settings copy; loader refuses phrases with "scope" or a code | TS-05, TS-23: 0 scope codes in any reply or in web settings / any |
| T-03 | E2, F1 | Information disclosure | The preview card shows a field the user may not see, or a hidden organisation | Card view built by F-014's view code as the user; masked fields null and listed; nearest visible organisation only | TS-06, TS-13 (masked-field case of FR-050): "Hidden" shown, value absent / value in reply |
| T-04 | E2, F1 | Information disclosure (existence) | Hovering an id the user may not open tells it exists | One 404 body for missing, hidden and archived (F-014, FS-ACC-04) | TS-06: identical bodies / any difference |
| T-05 | E2 | Repudiation | Restricted records read through the card leave no trace | F-006 read sequence: one access-log entry; fails closed with `log_unavailable` | TS-06: 1 entry per restricted card; 503 with no data on log failure / missing entry or data returned |
| T-06 | E2 | Denial of service | Hovering long lists floods the backend | Ask only after a 400 ms rest or on focus, once per opening; backend rate limit unchanged (429 with Retry-After) | TS-13: one request per opening; TS-06: 429 body / more requests or no limit |
| T-07 | E5 | Information disclosure | The style guide or its sample shows in live mode | Route decision: exactly `simulated` or `sandbox`; else not-found, chunk never requested; the sample is synthetic only | TS-15: not-found and 0 chunk requests in live, missing, unrecognised / any |
| T-08 | E6 | Information disclosure | The answer key ships in the web bundle or the mock seed | The web app never imports it; build test scans `dist` and the seed | TS-12: 0 answer-key values / any |
| T-09 | E6 | Tampering (data safety) | A new invented name matches a real person | Names from the invented cast; new names written under WVR-002, logged, screened (`name-screening.ts`) | TS-12: screening passes, log present / failure |
| T-10 | E1 | Tampering (injection) | User text or a setting phrase rendered as markup (composer, feed, trust strip) | React text only; source scan refuses `dangerouslySetInnerHTML` | TS-16, TS-22: `<b>x</b>` shown as text; 0 scan matches / markup rendered |
| T-11 | E7 | Elevation of privilege (apparent) | Command bar offers an action or create the user may not use | Entries only from MyAccess and `allowedActions`; every door decides again (FE-14) | TS-18: entries equal the answer key / extra entry |
| T-12 | E1 | Elevation of privilege (apparent) | Board move or inline edit offered without the right | Offered only with `edit` in `allowedActions`; owning feature's door decides | TS-14 / offered without `edit` |
| T-13 | E8 | Information disclosure | Density mark holds personal data | Value `compact` only; key listed in `browser-marks.ts`; cleared at sign-out | TS-09 and F-010's storage scan / any other value |
| T-14 | E3 | Spoofing / tampering | `sourceLink` points at a record the user may not open | Null on every merged door; a later feature sets it only after reading the target as the user | TS-05: `sourceLink` null on all merged replies / non-null |
| T-15 | E1 | Information disclosure | A feed or conversation preview shows a hidden field or an opinion about a named person | Preview built only from fields the reply holds unmasked; opinion fields never in previews | TS-16: 0 hidden fields / any |
| T-16 | E1 | Tampering (supply chain) | A new package is added for charts, drag and drop or fonts | No new dependency (ADR-F050-04); `package.json` diff check; no font request | TS-22 and TS-20 (network list has 0 font requests) / any |

## Privacy threats (LINDDUN), flows F1 to F3

| Id | Flow | LINDDUN | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|---|
| P-01 | F1 | Linkability | The card links a person to an organisation the user may not open | Nearest visible organisation only (F-014 FR-020) | TS-13 hidden-level case / any hidden name |
| P-02 | F1 | Identifiability | Avatar shows a photo | Initials only; no `<img>` in the avatar | TS-08 / any `<img>` |
| P-03 | F1, F2 | Non-compliance | Card or strip shows more than the work facts the record holds | Card holds only StakeholderCard fields; no opinion field (FS-SOC-05) | TS-06 field list / extra field |
| P-04 | F1 | Detectability | A user detects a hidden record from a card's behaviour | One 404 body and one not-found message | TS-06 / difference |
| P-05 | F2 | Disclosure of information | The strip names who confirmed a record | `checked` has no person; no name field in TrustFacts (`additionalProperties: false`) | TS-05 / name present |
| P-06 | F3 | Unawareness | Synthetic sample mistaken for real data | SIMULATED DATA tag on the style guide; sample marked `simulated: true` | TS-11 / tag absent |
| P-07 | F1 | Data minimisation | The card asks for linked lists and roles it does not show | `view=card`, 3 store calls | TS-06 / linked lists in reply |

## Residual risks

- The card reveals a person's summary to anyone who may open the person; this is the same data as the person's page
  (no new right). Recorded for the compliance owner in `privacy-assessment.md` (REG-003).
- Proposed colour values are checked by the contrast report at the first build task, not at plan time (no script could
  run in this session). A failing value is changed, never kept.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `governance/standards/security-standard.md` | as in repo | `4b287bcff04c` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | F-006 | `0fe4b48f8799` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.0.0 | `122511091703` |
