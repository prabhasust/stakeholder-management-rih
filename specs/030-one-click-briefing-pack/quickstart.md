# Quickstart: validate the briefing pack in simulated mode (F-030)

A run guide for a person or a test author. It shows that the feature works end to end against the mocks, with no tenant. Contracts: `contracts/`. Names: `data-model.md`. Test ids: `test-strategy.md`.

## Prerequisites

- Node.js 24.18.0, npm 11.16.0 (`.nvmrc`).
- `npm ci`.
- The pack regenerated at the new version: `npm run generate`, then `npm run validate` and `npm run reconcile`.

## Start

```bash
npm run start:local        # web app, BFF, every mock (simulated); prints the local address
```

## Scenarios

> Implement run, 2026-12-16: scenarios 1, 2, 6, 9 and 10 (the records-only parts) are covered by `tests/e2e/briefing-pack.spec.ts` and the integration tests, which ran. Scenarios 3, 7 and 8 need AI lines, now built (T018 to T020); the integration tests `briefing-ai-lines` and `briefing-ai-faults` cover them on the mocks (Inferred equivalence to a hand walk). Scenario 5 shows the export refusal. Nobody has walked this table by hand.

| # | Do | Expect | Tests |
|---|---|---|---|
| 1 | Sign in as the S&E lead test user (Yumi Rowntree). Open the briefing person subject `BRF-PERSON-01` (names: `answer-key/briefing-answer-key.json`). Select **Brief me**, keep the defaults, **Generate** | 8 sections in order; AI lines labelled "AI draft"; citations numbered; Evidence review counts | T-GEN-01, T-GEN-02, T-AI-01 |
| 2 | Select a line | Source preview shows its sources; **Open source** for interactions, commitments and risks; "No page yet" for issues and positions | T-UI-01 |
| 3 | **Edit** one AI line, **Save**, then **Confirm** each AI line or **Remove** it. **Mark reviewed** | Status "Reviewed — Yumi Rowntree, <date>"; **Export** appears | T-AI-06, T-REV-01 |
| 4 | **Export** → Word, then PDF | Two downloads; every page carries the sensitivity words and "SIMULATED DATA"; the SYS-011 mock shows two `record.export` events | T-EXP-02, T-EXP-04 |
| 5 | Sign in as the Retail-facing engager (Asha Anand); brief, review and export the same subject's Retail case | Export refused with the fixed message (G02-B interim) | T-EXP-03 |
| 6 | Sign in as the executive (Satoshi Charlton) | Records-only pack; "From records" history; no Confirm, Mark reviewed or Export | T-HIST-01, T-UI-07 |
| 7 | Switch the assistant mock to `down` (scenario engine `fault.set`); brief again | "AI summaries are not available right now…"; "From records" history | T-FLT-01 |
| 8 | Brief on `BRF-GENERAL-01` as Fiona Macrae | The summary citing the Sensitive interaction is left out, with its notice; no AI Suggestion row holds that interaction's id | T-AI-05 |
| 9 | Open **Briefings** | The issue chooser; no meetings section while F-018's calendar switch is off or the user has not opted in (no calendar read); otherwise the user's own meetings, read without any event body (CR-F017-BRIEF) | T-MEET-01, T-UI-06 |
| 10 | As a hub administrator (Thuy Feng) | No Briefings item and no **Brief me**; direct calls give 403 | T-FENCE-04 |

## Run the checks

```bash
npm run build && npm run lint && npm run type-check
npm test                                  # unit, component, contract, integration, security
npm run test:e2e -- --grep briefing       # browser, axe, pictures
npm run probe                             # Retail-side probe incl. the three briefing doors
python3 governance/scripts/check_residency.py
python3 governance/scripts/check_graph_scopes.py
```

Expected: build, lint and type-check pass. `npm test` has failures outside F-030 (see `implementation-notes.md`, round 1). A bare `npm run probe` says `result=incomplete`, as on the base; the record doors are exercised by `npx vitest run tests/system/access-probe-records.test.ts`. The probe reports the briefing doors as "nothing given" for Network records from the Retail side.
