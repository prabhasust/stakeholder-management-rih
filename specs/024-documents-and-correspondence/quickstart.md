# Quickstart — validate F-024 in simulated mode

**Status**: Ready for review; as built at T102. A run guide, not code. Details: `contracts/`, `data-model.md`, `test-strategy.md`.

## Prerequisites
- Node.js 24.18.0 and npm 11.16.0 (`package.json` engines); `npm ci`.
- No tenant, no internet: everything runs on loopback against the mocks (records, documents on port 3444, labels).

## Build the pack and start
1. `npm run generate` — builds the pack (next free minor version; R-13), the seeds, the generated upload files in
   `data/synthetic/generated/uploads/` and `answer-key/document-answer-key.json`.
2. `npm run validate` and `npm run reconcile` — pack checks; Local pack counts within 5%.
3. `npm run start:local` — the one start command; the backend, web app and mocks.

## Scenarios (expected outcome from the answer key)
| # | Do | Expect | Contract / test |
|---|---|---|---|
| 1 | As an Engager, open a person in scope, Documents tab, Upload `UPL-DOCX-OK` | "Document uploaded and labelled."; the page shows both labels; the tab lists it | `uploadDocument`; TS-05 |
| 2 | Upload `UPL-OVER-4MB` | "This file is bigger than 4 MB…"; nothing stored | TS-06 |
| 3 | Set the documents mock to `down`, upload | M-23; nothing saved or queued | TS-09 |
| 4 | Set the labels mock to `down`, upload | M-02; "Label not applied"; clear the fault, "Try the label again" → label state applied | TS-08 |
| 5 | Link `DOC-MULTI` to a record at another level | M-13; nothing changes | TS-13 |
| 6 | Filter a tab by role "Regulator" | only documents with a person link in that role | TS-15 |
| 7 | As an Executive, open a `.docx` document | "Open" and "Download"; no "Edit in Microsoft 365" | TS-20 |
| 8 | As a Network user, open a Retail-facing document's address | the same not-found page as a random address | TS-04 |
| 9 | As the hub administrator, `PUT /api/v1/document-settings/documents.types` retiring a type | the next upload cannot choose it; documents that hold it show it with "(retired)" | TS-12 |

## Run the checks
`npm run build`, `npm run lint`, `npm run type-check`, `npm test -- tests/contract/document-bff-contract.test.ts`
(first), `npm test -- tests/system/document- tests/security/document-`, `npm run probe`,
`npm run test:e2e -- tests/e2e/document-`, `npm run test:perf:documents`.

As built (T102): the browser filter `npm run test:e2e -- tests/e2e/document-` also runs the picture review checks
(`document-screen-review.spec.ts`, T098). The review pictures are taken with `npm run test:e2e:shots-documents`
(`evidence/screens/`, 117 pictures; T097). The pack is version 2.17.0. In simulated mode "Edit in Microsoft 365" is
never shown (scenario 7 holds for every user); the real link is a sandbox step (`sandbox-handoff.md`).

## Sandbox (a person, not the agent)
TS-34 co-authoring, TS-35 (SharePoint's built-in malware detection is on; DEC-F024-07, OI-F024-09) and OI-F024-03/-04
checks in the UST tenant; results in `sandbox-handoff.md`.
