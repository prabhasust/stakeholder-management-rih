# Threat model (D04): F-052 Theme version 3

**Stage**: plan | **Date**: 2026-12-08 | **Reviewer**: security lead (draft by the agent)

F-052 adds no door, no data flow, no trust boundary, no identity and no external service. It changes token values, CSS and
two published schemas. The elements below are those it touches; each threat has a control and a test with a pass and fail
criterion (tests from `test-strategy.md`).

## Elements

| Element | Trust | What changes |
|---|---|---|
| E1 Token package (`packages/design-tokens/`) | build time, in the repository | values, five new colour roles, `resolveColour`, pair list |
| E2 Apply step (`apply-tokens.ts`) in the browser | browser, after sign-in or on the sign-in page | uses `resolveColour`; ignores `font.size.body` |
| E3 Environment profile (loader and schema) | settings, written by a person | `tokenOverrides` loses `font.size.body`, gains five colours |
| E4 Contrast report (`npm run tokens:contrast`) | build and CI | 7:1 in contrast, `notChecked` list |
| E5 Shell and shared CSS | browser | colours, sizes, weights, line boxes, bottom bar current item |
| E6 Evidence and design target (screenshots, JSON, `target.html`) | repository | new files, people shown |

## STRIDE

| Id | Element | Threat | Control | Test, pass / fail |
|---|---|---|---|---|
| T-52-01 | E3, E2 | **Tampering**: a profile puts CSS (`url(…)`, `;`, `}`) into one of the five new colour tokens | `hexColour` pattern in the schema; `isSafeTokenValue` in the apply step (T-08 unchanged) | TS-01, TS-05: a bad value in each new token is refused / any is applied |
| T-52-02 | E3 | **Tampering**: a profile still sets a text size and is silently accepted | `font.size.body` removed from `tokenOverrides` (refused at load); removed from `SAFE_VALUE` | TS-01: refused / accepted; TS-05: not applied / applied |
| T-52-03 | E1, E4, E2 | **Spoofing of proof**: the report proves one colour while the screen draws another (the derived bar) | one `resolveColour` used by both; the sidebar's own focus-ring override is removed, so the ring drawn is the ring proved | TS-05: same colour for the same input / differs; TS-07: sidebar outline = `color.focus.ring` / another colour |
| T-52-04 | E5 | **Information disclosure by omission**: the quieter 11 px "Simulated data" pill is missed, so simulated data is taken as real | pill kept in the top bar on every page with its accessible name; its pair in the report | TS-08 V3-E on every route: visible / hidden; TS-04 pair passes / fails |
| T-52-05 | E5 | **Repudiation of state**: the current item or a status is shown by colour alone after the change | `aria-current`, weight and bar; status words and icons kept (NFR-UX-04); forced colours | TS-07, TS-11: two non-colour signals / fewer |
| T-52-06 | E5 | **Information disclosure**: restyling hides the masked-field "Hidden" marker or the sensitivity badge | no word or element changes (FR-012); behaviour suites unchanged | TS-14: masking assertions pass unchanged / changed or failing |
| T-52-07 | E5 | **Denial of service (usability)**: 11 and 12 px text unreadable, or a screen loses content at 200% zoom or 320 px | contrast floors (FR-018), reflow checks | TS-04, TS-11: pass / any fail |
| T-52-08 | E5 | **Elevation via look**: a control the role may not use looks enabled | no change to what the UI offers; disabled state and words kept; disabled colours `notChecked` with reason | TS-14 / any access assertion changed |
| T-52-09 | E5 | **Information disclosure**: a font file or font service is fetched (sends the user's address to a third party) | no font file; `font.family.display` holds the system stack | TS-16 no-font check: 0 requests / any |
| T-52-10 | E6 | **Information disclosure**: the owner's reference (a real organisation's name and logo) or a real person enters the target, screenshots or code | the target is drawn from the cast only; the reference stays outside the repository; cast check | TS-15: 100% cast, no reference wording / anything else; review at G3 and G5 |
| T-52-11 | E1 | **Tampering with evidence**: the version 2 value check or layout comparison is weakened to pass | check (a) built from the FR-007 table; layout spec env-gated, compare script fails on any declared size | TS-03 plant fails / passes; TS-06 0 px / any |

## LINDDUN (privacy)

No new data flow, store or processing of personal information. The only people shown are the synthetic pack's invented
cast, in screenshots and the target (FR-025).

| Id | Category | Threat | Control | Test, pass / fail |
|---|---|---|---|---|
| L-52-01 | Identifiability | a screenshot or the target shows a real person or organisation | cast only; names checked | TS-15: 100% cast / any other |
| L-52-02 | Non-compliance | evidence written by hand ("no data written by hand", FR-025) | screenshots taken from the started system in simulated mode | TS-15 harness / hand-made picture |
| L-52-03 | Disclosure | restyling reveals a field the role may not see | FR-012; behaviour and masking suites unchanged | TS-14 / changed |

No AI behaviour is added (spec governance flags), so no AI-specific threat applies.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/spec.md` | G2 approved | `fef2170da7a6` |
| `specs/050-design-system-and-modern/threat-model.md` | F-050 (T-08 control) | `9598136b4228` |
