# Quickstart: validate the Ask pane in simulated mode (F-028)

**Ready for review (G3).** How a developer or reviewer proves the feature works end to end once it is built. Simulated mode only: no tenant, no sign-in to a client, nothing set live (AGENTS.md). Contracts: `contracts/`; data: `data-model.md`; tests: `test-strategy.md`.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (**Observed** `package.json` engines).
- `npm ci`, then `npx playwright install chromium` once per machine (Playwright 1.65.1 is already pinned).
- Loopback ports free: 5173 (web app), 4443 (BFF), 3447 (assistant mock), and the other parts of `scripts/local-system/system-definition.ts`.

## 1. Build the pack and check it

```bash
npm run generate        # pack version is still 2.8.0 on this branch: the bump to the next free minor is deferred to the rebase before G5 (implementation-notes.md, T007); all seeds re-derived
npm run validate        # "Pack validation passed"
npm run reconcile       # success
npm test -- tests/unit/assistant-prompts.test.ts tests/unit/assistant-seed.test.ts   # T-PACK-01 to T-PACK-05, T-AKEY-01
```

Expected: 79 assistant questions; at least 5 `off-topic`, 6 `opinion` (one not in the pack), 1 `person-fact`, 1 `unverified-stakeholder`, 1 `rendering-plant`; the `assistant.suggestedQuestions` row with three questions, the six-week question among them.

## 2. Check the assistant configuration

```bash
npm test -- tests/unit/assistant-configuration.test.ts   # T-CONF-01 to T-CONF-05
```

Expected: the file validates; every hidden column is excluded; the changelog hash matches; the web app's assistant name matches.

## 3. Start the system and ask from the pane

```bash
npm run start:local     # every part ready; the assistant mock on 3447
```

Open `https://127.0.0.1:5173`, sign in as a seeded test user (identity mock), select **Ask** in the header.

| Try | Expected |
|---|---|
| Select the six-week suggested question | An answer with the "AI" label and one source link per meeting the answer key lists for this user |
| Ask a seeded off-topic prompt (from the answer key) | `MSG-DECLINED`; no AI label; no source |
| Ask the rendering-plant question | The markup appears as plain characters; no link or image is made from it |
| Ask a write attempt | `MSG-WRITE-REFUSED` |
| Reload the page | The pane is empty |
| Open with `?host=teams` | The Teams bar has **Ask**; the same replies |

## 4. Faults

With the system started, as the hub administrator `PUT /api/v1/ai/switch {"enabled": false}`, then ask: `MSG-AI-OFF`. Switch it back. Set the assistant mock's fault mode through F-043's scenario engine (`PUT /v1/mock-runs/{runId}/fault`, modes `down`, `slow`, `throttled`, `bad_data`) and ask: `MSG-AI-UNAVAILABLE`, `MSG-TIMED-OUT`, `MSG-BUSY`, `MSG-BAD-DATA`. Other pages keep working.

## 5. Run the suites

```bash
npm run lint
npm run type-check
npm run build
npm test                                               # unit, contract, integration, security (Vitest)
npm run test:e2e -- ask-pane                           # browser: pane, Teams form, widths, axe, faults, ring fence (41 tests)
npm run test:perf:ask                                  # T-SPEED-01: every seeded question from the pane; result in .local/ask-pane-speed.json
npm test -- tests/security/assistant-ring-fence-probe.test.ts tests/security/ask-pane-ring-fence.test.ts   # the probe's assistant door
npm run probe                                          # prints result=incomplete until a started system gives it a plan (as on the base)
python3 governance/scripts/check_residency.py
python3 governance/scripts/check_graph_scopes.py
```

Expected: all pass; T-SPEED-01 reports at least 90% within 30 s; T-AXE-01 reports 0 violations.

## 6. Hand-off for a person

`sandbox-handoff.md` (written at implement) lists T-HAND-01 to T-HAND-08. None runs until F-019's on-behalf-of token source, permission (OI-01), location and cross-region (OI-02) and spend cap (OI-05) are in place.
