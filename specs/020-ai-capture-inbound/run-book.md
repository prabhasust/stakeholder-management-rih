# Run book: AI capture (inbound) (F-020, T080)

**Ready for review (G5).** Simulated mode only, on a developer workstation or CI runner. Production monitoring belongs to F-011. Each step names a command, a door or a file. Names and states are those of `data-model.md` section 1; door shapes are in `contracts/ai-capture-bff.openapi.yaml`. Procedure shared with F-019 (starting the system, the mock's control credential) is in `specs/019-assistant-connector-and-ai/run-book.md`.

**How far the steps were checked.** **Observed:** `npm run test:perf:ai-capture` and `npm run test:e2e -- ai-capture` start the local system (the same start as `npm run start:local`) and every part, `assistant-mock` included, reported `result=ready`; the door calls below are the calls the tests in `tests/integration/ai-capture-*.test.ts` make through `startSystem()`, and they passed (`implementation-notes.md`, T078). **Not run by the agent:** `npm run start:local` itself on a workstation, a by-hand call of the mock's control routes, and the rollback itself (the revert and `npm run generate` to 2.16.0 would change this branch, so they were not run; in a real store it is a person's, and simulated runs keep nothing). A person should run section 1 once on a workstation before relying on the rest.

## 1. Start and check

| Step | Command or file | What you see |
|---|---|---|
| Prepare the pack | `npm ci`, then `npm run generate` | Pack 2.17.0; every seed re-derived (`quickstart.md`) |
| Start everything | `npm run start:local` | A ready line per part, `assistant-mock` (port 3447) among them, with seed `sys-009` at pack 2.17.0. A seed of another pack version stops the start with exit 1 |
| Read what the mock is | `GET https://127.0.0.1:3447/_srih/description` | Mock version 1.2.0 and rules AST-01 to AST-13 (`mocks/assistant/SPEC.md`) |
| Open an item and see a proposal | Browser: sign in as U1, open the showcase email `CAP-C37` (`quickstart.md`, scenario 1) | The review is usable at once; "AI suggestion · Not saved" and values marked "AI suggested" follow |
| Run the checks | `npm test -- tests/security/ai-capture- tests/integration/ai-capture` | All pass |

## 2. Read what happened

| What | Where | Notes |
|---|---|---|
| The mock's status view and request log | Mock control `GET /v1/mock-runs/{runId}/status` (F-002), with the simulation control credential from `<outputFolder>/simulation-control-token` (0600) | Per call: time, user, request id, the **case id** in the question field (or `unknown`), outcome, fault mode. Outcomes read `askInConversation:proposal`, `askInConversation:no_proposal` or `askInConversation:400`. Never a value or text (AST-07) |
| The door's line for every call | The backend's standard output: `"source":"capture-proposal-door"` | `correlationId` (the call's `X-Request-Id`) and `result`: the view's state word, or the kind of problem it refused with |
| The line for each assistant request | The backend's standard output: `"source":"capture-proposal"` | `requestId` (the proposal's own id, the one on the AI query entry, the log rows and the mock's log), `correlationId` and the outcome word |
| The line for each second-phase run | The backend's standard output: `"source":"capture-follow-ups"` | `state` (`ran` or `running`), `finished`, `stillWaiting`, `refused`. A `stillWaiting` that does not fall over several runs is a stuck item (section 4) |
| The AI query entry | F-006's access log, `GET /api/v1/access-log/entries` as the hub administrator; `action` `ai-query`, table `srih_captureitem`, `detail` `aiOutcome=<outcome>` | One entry for each proposal request (data-model 1.4). Outcomes: `proposed`, `ai_switched_off`, `not_sent_note`, `not_sent_opted_out`, `source_gone`, `ai_unavailable`, `throttled`, `timeout`, `bad_data`, `discarded_item_closed`. Also one `ai.query` event in F-008's outbox. No text, no value |
| The log rows of a proposal | The records mock, table `srih_aisuggestions` (tests read it with `logRowsOf`) | One row per value shown; the `action` column is empty until confirm or dismissal records `accepted`, `edited` or `rejected`. Nobody can change or delete a row (RS-24) |
| Refusals | F-006's access log (403 and 401 refusals); a 404 for another user's item has the door line only | Same rule as F-018 |

Ids are written as plain identifiers only; any other text is written as `invalid`, so no name or value can reach a line (`services/bff/src/capture/ai/capture-diagnostics.ts`).

## 3. What each user-facing state means

The words are in `apps/web/src/features/capture/ai/ai-capture-messages.ts`; the states are `proposalState` in the door's reply.

| State | The user sees | Cause | What to do |
|---|---|---|---|
| `shown` | Values marked "AI suggested", header "AI suggestion · Not saved" | A stored proposal exists | Nothing. The user accepts, edits or rejects each value |
| `preparing` | "Preparing AI suggestions…" | Another request for this item is running | Nothing; the screen asks again (up to 6 repeats, 5 s apart) |
| `switched_off` | "AI suggestions are switched off" | The hub administrator switched AI off (`PUT /api/v1/ai/switch`), or every capture field is Off | Switch it on if wanted. Capture works meanwhile |
| `not_available` | "AI suggestions are not available now" | The assistant was down, slow, throttled, gave bad data or was refused by CON-11's sandbox conditions | Read the entry's outcome (section 2). The next opening asks again. Nothing partial was stored |
| `not_for_notes` | "AI suggestions are not available for pasted notes" | The item is a pasted note (Q2, option C) | None; by design. No note text leaves the hub |
| `opted_out` | "AI suggestions are not available because calendar matching is off for you" | A matched meeting whose user has opted out | The user turns calendar matching on, if they want |
| `source_gone` | "The original is not available, so there are no AI suggestions" | The email or meeting cannot be read as the user | None |
| `closed` | No AI part | The item was confirmed or dismissed while the request was running; the late reply was discarded (`discarded_item_closed`) | None |

Other words a user may meet: "Decide on each AI suggestion before saving - <names>." (confirm pressed with values waiting; nothing saved); "Not a known stakeholder" (a name the user may not open or the hub does not know).

## 4. Switch a fault, and the second phase

| Step | Command or file | Notes |
|---|---|---|
| Set a fault on the run the backend uses | In tests: `system.assistant.setFault(mode)`. By hand: F-043's `PUT /v1/mock-runs/{runId}/fault` with the control credential | Modes: `down`, `slow` (10 s), `throttled` (429, Retry-After 30), `bad_data`, `duplicate`; `none` clears it. Open a new item: `not_available` for the first four, one proposal for `duplicate` |
| Clear | The same, with `none` | The next opening asks again; a failure is never stored |
| Finish an owner's second phase by hand | `POST /api/v1/capture/ai-follow-ups/runs` as that user, with an `Idempotency-Key` header (a new uuid) and no body | Reply `{state, finished, stillWaiting, refused}`. Finishes at most 10 items a run, oldest first; `running` means another run for this user is going, so nothing was done. The web app calls it by itself after a confirm and on the session tick |
| Find items waiting in `confirming` | The records mock, table `srih_captureitems`, column `srih_aiproposal`, state `confirming` | Each such item holds accepted commitments or log outcomes not yet written |

## 5. Rollback

**Source:** `plan.md` (Rollback), `cost-model.md` (rollback cost: no tenant, cloud or licence change in simulated mode; no cost).

Full rollback, in this order:

1. **Before reverting, finish the second phase for each owner with items in `confirming`.** Run `finishCaptureFollowUps` (section 4) as each owner until `stillWaiting` is 0. If it does not reach 0 (a step keeps failing), list the item ids and owners and stop: reverting now would leave accepted commitments or log outcomes unwritten. In a simulated run nothing is kept, so this applies to a real store only.
2. **Revert the merge commit** of the feature. This removes the two doors, the CON-11 operation `proposeCaptureFields`, the mock answers, the screen parts, the generator module and the change requests CR-F020-01 to CR-F020-08 together.
3. **Restore pack 2.16.0:** `npm run generate`. Every seed is re-derived at the earlier version. Then `npm run validate`.
4. Sentiment returns to F-019's default.
5. Check: `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, then start the system and open a capture item: F-018's review shows no AI part.

What stays after a rollback in a real store: AI Suggestion log rows (no user and no service can delete one), so their capacity stays; an `aiProposal` value on an open item is ignored by F-018's screens. `aiProposal` and the three sign-off columns are optional, so no data migration is needed.

Partial rollback (keep the pack, stop AI capture): the hub administrator switches AI off (`PUT /api/v1/ai/switch` with `{"enabled": false}`), or sets every capture field Off. The door answers `switched_off` and capture carries on as in F-018, with no release (FR-024). Switch it back on the same way.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/020-ai-capture-inbound/plan.md` (Rollback) | plan stage | not recorded here |
| `specs/020-ai-capture-inbound/data-model.md` sections 1.3, 1.4 | plan stage | not recorded here |
| `specs/019-assistant-connector-and-ai/run-book.md` | F-019 T038 | not recorded here (format and shared steps) |
