# Implementation notes: Assistant Connector and AI Controls (F-019)

**Ready for review** of the tasks done so far (see "Progress"). Labels: **Observed** (run in this session and seen), **Inferred** (reasoned), **ASSUMPTION** (no approved source decides it; the most restrictive reading taken).

## 1. Contract parse and lint (T001; G3 condition 1, DEC-F019-11)

| Check | Result (**Observed** 2026-12-05) |
|---|---|
| `assistant-copilot-studio.openapi.yaml` parses as OpenAPI 3.1 (`yaml` 2.8.0, through F-002 `loadOpenApiContract`); every `$ref` resolves | Pass |
| `assistant-bff.openapi.yaml` parses as OpenAPI 3.1; every `$ref` resolves | Pass |
| `assistant-seed.schema.json` and `assistant-answer-key.schema.json` compile in Ajv 8.17.1, strict mode on, `x-data-class` registered as an annotation keyword | Pass; with the keyword not registered, strict mode refuses the seed schema (so strict is really on) |
| Every property of the four files carries `x-data-class` in `general`, `general-personal`, `sensitive`, `restricted` (T-DCF-01 (b)) | Pass |
| `AnswerSource` kind rule (T-CTR-02) | Pass: incomplete and mixed sources refused, complete sources of each kind accepted |
| Vendor `Activity.type` is an open string | Pass (`futureType` validates) |
| **Spectral** | **Spectral: not run (not installed).** No `spectral` on the path and none in `node_modules/.bin`; no package added. Handed to the tech lead by T037 with a G5 deadline. P5 is not marked passed |

Test: `tests/contract/assistant-contract-files.test.ts` (17 cases).

**ASSUMPTION (reading of "every property carries x-data-class")**: a property is classed when it carries `x-data-class` itself, or, when it only groups other fields (an object with `properties`, or an array of such objects or of `$ref`s to them), when every field inside it is classed. Conditional keywords (`if`, `then`, `else`, `not`) restate fields already declared and are not walked. Under this reading all four approved files pass unchanged; a stricter reading (a class on every grouping property too) would fail on `Activity.entities`, `AssistantAnswer.sources`, `questionSet`, `entries` and similar, and would need the approved contracts changed.

## 2. Base values read at T002 (re-read, not copied)

Filled by T002 below.

## 3. First failing run

One row per test task, filled as each test is seen failing before its code.

| Task | Test file | First failing run (**Observed**) |
|---|---|---|
| T001 | `tests/contract/assistant-contract-files.test.ts` | **Passed at once**, as the task foresees: the four contract files are approved artefacts that already exist and the test only reads them. Proof the check can fail: two deliberately broken in-memory copies are part of the test and are refused (one with `AnswerSource.title`'s `x-data-class` removed, reported as `AnswerSource.title: no x-data-class`; one with a source field classed `opinion`) |
| T-START-01 routes part (T035) | `tests/integration/assistant-start.test.ts` | Its failing-first evidence is T019, T020 and T028, which reach the same six BFF operations through `startSystem()` and fail before T022 and T029 (TF1 item 7); T035 also runs it once against a backend started without the assistant module and records that failure |

## 4. Spec wording for re-approval at G5 (DEC-F019-14)

No task edits `spec.md`. Proposals:

1. **Edge case "bad data" for an empty or too-long question.** The spec's edge case calls the answer to an empty or too-long question "bad data". The contract and data-model §1 answer it `400 bad_request` with `field: question` (the "bad data" wording names the caller's view, not the problem type). Proposal: the edge case reads "`bad_request`, naming the field `question`" (analysis L2).

## 5. Decisions taken by default

(none yet)

## 6. Plan documents updated

(none yet)

## 7. Progress

| Task | Time | Test command and result |
|---|---|---|
| T001 | 2026-12-05 19:24 | `npm test -- tests/contract/assistant-contract-files.test.ts`: 17 passed (**Observed**) |

## 8. How to read this change

Filled in T039.
