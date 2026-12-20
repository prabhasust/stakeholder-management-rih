# CR-F016-10 — Ask: raise the source limit from 50 to 167

**Status**: Decided by the product owner (option B), pr gate feedback 4 and 5, B2, 8 Dec 2026. Built in simulated mode.
**Against**: F-019 (assistant connector and AI controls). F-028 is affected only through the route it calls: no F-028
setting or test pins the old value (its "50" is the number of permission questions).

## Change

| | Old | New |
|---|---|---|
| Sources one answer may carry (`CITATION_MAX_COUNT`, `connectors/assistant/port.ts`) | 50 | **167** |
| Entities in one message of the vendor contract | 100 | **167** |

The agreed answer to the six-week question (FS-ASK-01) holds **157 sources** in pack 2.12.0 (32 meetings). 167 is that
count and a margin of 10, and no more.

**Why**: the reference answer is "all the meetings" (FS-ASK-01; F-019 `spec.md` lines 192 and 296). To stay inside 50
the question had been asked without F-050's and F-016's meetings, and 6 pack meetings (INT-139, 140, 142, 144, 146,
148) were missing from the narrowed answer. Both filters are removed.

**Unchanged**: one setting, enforced in the same place (`connectors/assistant/reply-reader.ts`). An answer over the
limit is refused whole as bad data, never trimmed. Every source is still read again as the asking user, any failure
still withholds the whole answer, and no other AI control changes. The question limit (2,000 characters), the answer
limit (20,000 characters) and the 28,000 ms assistant budget are as before.

## Extra sources per question, and cost

Only a question whose answer cites more than 50 sources is different; before, it got no answer. The most one question
can now cite is 117 more than before. In pack 2.12.0 the six-week question is the only one affected.

| Part of a question | Effect (reasoned, not measured; no price is assumed) |
|---|---|
| Calls to the assistant | None extra: one question is still one conversation and one message |
| Record and document reads | One per source, as the user (two for a position version). Up to 117 more, so up to about 3.3 times the old maximum |
| Request limits of the record store | A long answer uses more of the asking user's share. Not measured |
| Time to answer | The source reads run one after another, after the assistant's 28,000 ms budget, so a long answer takes longer by up to the same factor. Speed goes to the one end-to-end pass (WVR-PERF-01) |
| Access log | Over 100 sources the AI query entry is written as 2 linked parts; each restricted read still writes its own entry |
| Assistant charges | **Unknown**: whether the real service meters by the amount of grounding or answer text is not known here. Cost owner to check in sandbox (F-019 OI-05) |

## Risks for the reviewer

- **The margin is small.** The pilot pack's target is 38 meetings (SYN §10.3; F-019 spec line 192) and the pack holds 32.
  At about 5 sources a meeting (Inferred), roughly two more meetings use up the margin. The test
  `tests/unit/assistant-six-week-answer.test.ts` then fails, and the limit needs a new change request.
- **The real agent may cite fewer.** Whether Copilot Studio can return 157 citations in a reply is **[Confirm]** in
  sandbox. The mock is early warning only (NFR-INT-11).
- **A long list on screen.** The Ask pane lists every source; nothing groups or folds them.

## Files changed

| File | Change |
|---|---|
| `connectors/assistant/port.ts` | 50 → 167 |
| `specs/019-…/contracts/assistant-bff.openapi.yaml`, `assistant-seed.schema.json`, `assistant-copilot-studio.openapi.yaml` | The same number |
| `specs/019-…/connector-specification.md`, `contracts/assistant-port.md`, `data-model.md`, `plan.md`, `architecture/ADR-F019-04-ai-query-entry.md` | Text states the new number; ADR notes the linked log parts |
| `data/synthetic/assistant-question-set.ts` | No meeting is left out of the six-week question |
| `data/synthetic/seeds/sys-009.json`, `answer-key/`, `directory/generation-log.json` | Regenerated |

## Tests

| Test | Proves |
|---|---|
| `tests/contract/assistant-source-limit.test.ts` | 167 pass, 168 are refused, also when split over messages; the three contracts agree |
| `tests/unit/assistant-six-week-answer.test.ts` | The agreed answer equals the meetings counted from `seeds/sys-006.json`; margin exactly 10 |
| `tests/integration/assistant-six-week-reply.test.ts` | Through the hub: the full answer, every source logged in linked parts |

No test of the old value existed to move (Observed: no test named `CITATION_MAX_COUNT` or 50 sources before this change).
