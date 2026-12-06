# F-050 sandbox hand-off

**Ready for review.** What a person must run in sandbox mode (the UST tenant or a vendor test system), because the build
ran only against the mocks. A mock applies a copy of the access rules: it is early warning, never proof.

## 1. Runs for a person

| # | What to run | Why a mock is not enough | Pass when |
|---|---|---|---|
| 1 | The card view (`?view=card`) and `trust` on every register and records reply, in the UST sandbox against the real records store | Parity: the mock builds the same shape; only the real store proves the fields and the masking come back the same (T-14, T-15) | Person and organisation card views carry no hidden field; `trust.sourceLink` is `null` on every merged reply; a record the user may not open gives the one 404 body |
| 2 | The access probe (`npm run probe`) and `tests/security/register-ring-fence.test.ts`, `access-ring-fencing-pack.test.ts`, with the new surfaces of T013 | Evidence for access rules comes from real services | The preview card and the card view are refused to the same users as the full record (D14, OI-F050-05) |
| 3 | The dark and contrast themes in a real Teams tab (F-010's Teams path, `?host=teams&theme=dark` and `theme=contrast`) | Teams passes the theme; only a real tab shows whether the host frame and the page agree | Every themed screen in the three sets reads cleanly in the tab; the SIMULATED DATA tag is in view when the mode is not live |
| 4 | The style guide at `/design-system` in sandbox mode | The page is shown only in simulated and sandbox mode | The page shows; in live mode the address asks for no style-guide code |
| 5 | A second brand's profile in sandbox (`second-brand.json` as the model) | Brand values are settings; only the client's set proves their contrast | `npm run tokens:contrast` passes for the client's profile |

## 2. Still open for a person

- **Contract lint (Spectral).** `spectral: not run` because Spectral is not installed (F-008 OD-4). It stays Open for the tech lead before G5 (G3 condition 5, plan principle P5).
- **Spec wording gap (G3 condition 6d).** Story 10 scenario 8 in `spec.md` does not quote the FR-060 empty and unavailable words. The words are asserted by test (`design-words.test.ts`, `AssistantPanel.test.tsx`); the person who owns `spec.md` decides whether to quote them.
- **Profile file to update (T010).** `infra/profiles/ust-internal.proposed.profile.json` must be updated by a person to profile `1.4.0` with the same 12 `trustStrip.whoCanSee` phrases as the fixture profiles. It is hosting configuration and is not written by the build.
- **Pipeline check.** `pipeline/proposed/f050-design-system-checks.yml` is for a code owner to install (see its `.md`).

## 3. Open items (from `checklists/open-items.md`)

| Id | Question | Owner | Due |
|---|---|---|---|
| OI-F050-01 | Primary button case: capitals (as built) or sentence case | Product owner | Before G5 |
| OI-F050-02 | Typeface: system stack (as built) or a self-hosted open-licence face | Product owner | Before G5 |
| OI-F050-03 | Trust strip wording for a directory-synced person | Product owner | G3 (assumed, pending review) |
| OI-F050-04 | Carrier of the profile card's Email action (absent until named) | Product owner | Before that feature's G2 |
| OI-F050-05 | D14: the preview card adds no new access path | Compliance owner and security lead | G3 record; sandbox run 2 above gives the evidence |
| OI-F050-06 | REG-004: sentiment pattern, profiling | Compliance owner | F-016 / F-035 G3 |
| OI-F050-07 | P-03 palette sizes (8 categorical, 5 sequential) | Product owner, design lead | G3 |
| OI-F050-08 | New glossary terms | Glossary owner | G4 |

## 4. Work carried to F-051

`specs/050-design-system-and-modern/review/moved-to-F-051.md` lists the work moved to F-051: the work record and light social feed families, the keyboard shell (command bar, Ask pane), the adoption guide and threat tests T-11 and T-12.
