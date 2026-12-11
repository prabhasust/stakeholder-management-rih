# UI contract: the AI parts of the capture review screen (F-020)

**Ready for review (G3).** What the review screen of F-018 gains (design-system §12.3, the parts F-018 left out under its FR-014). Written before code (P5). The screen calls only the backend-for-frontend (`ai-capture-bff.openapi.yaml`, F-018's `capture-bff.openapi.yaml`); nothing is fetched from Microsoft or the assistant by the browser (NFR-INT-06). Names of states are those of `../data-model.md` §1.2 and §1.3.

## 1. Components (reuse first, P3; design-system §13 rule 2)

| Part (§12.3) | Component | Built by | F-020 change |
|---|---|---|---|
| Page header pill "AI suggestion · Not saved" | `StatusPill` (attention tone) | F-050/F-051 (**Observed** `apps/web/src/shared/components/StatusPill.tsx`) | none; shown instead of F-018's "Not saved" pill while `proposalState` is `shown` and at least one value is shown (FR-009) |
| "AI suggested" mark beside each value | `AiLabel` | F-013 (**Observed** `AiLabel.tsx`, shows "AI") | **CR-F020-07**: optional `words` prop; F-020 passes "AI suggested". Icon + words + AI accent colour; never colour alone (FS 9.2). Screen readers read "AI suggested" (NFR-UX-04) |
| "AI-generated" chip on the "Review suggested record" card | `Chip` (`chip-ai`) | F-013 | none |
| Highlights in the original | `HighlightedText` | listed for F-018 in §12.5, **not built** (**Observed**) | built in `apps/web/src/shared/theme-components/HighlightedText.tsx`; text rendered as text; spans from `SummaryValue.spans`; attention tint; a span outside the text is ignored |
| Citations on the summary | `CitationLink` | listed for F-019/F-030 in §12.5; reuse if present at implement, else built in `shared/theme-components/` | links to the "Original email" / original meeting card (`SourceCard`, F-018) |
| Draft commitment callout | `Callout` (attention) | F-051 (**Observed** `shared/theme-components/Callout.tsx`) | none; holds the draft fields and accept, edit and reject |
| Accept, edit, reject per value; "Accept all suggestions" | `ValueDecision` (new, `apps/web/src/features/capture/ai/ValueDecision.tsx`) | F-020 | composes `Button`s and `AiLabel` |
| Sentiment reminder (BRU-14) | `Callout` (info) | F-051 | "Sentiment about people must be professional and factual." |
| "Not available" words | `AiUnavailableState` | F-013 (**Observed**; fixed words) | **CR-F020-07**: optional `message` prop; F-020 passes the words of §2 |

## 2. States and words (one per `proposalState`, plus value states)

| ID | State | What the screen shows |
|---|---|---|
| AIC-01 | `preparing` | F-018's review, usable; in the "Review suggested record" card a line "Preparing AI suggestions…" with a progress indicator; no value marked. Confirm and Discard work (FR-008) |
| AIC-02 | `shown`, full proposal | pill "AI suggestion · Not saved"; chip "AI-generated"; every value with "AI suggested"; highlights in the original; summary citations; draft commitment callout |
| AIC-03 | values `accepted`, `edited`, `rejected` | each mark replaced by its outcome ("Accepted", "Edited", "Rejected"); each changeable until confirm or dismiss (FR-010) |
| AIC-04 | confirm refused | F-018's error banner with "Decide on each AI suggestion before saving - …" naming each value waiting; focus moves to the first (FR-011) |
| AIC-05 | draft commitment needing a date | callout with empty due date and "Add a due date and an owner to accept this commitment"; accept disabled until complete (FR-020) |
| AIC-06 | sentiment with its reminder | sentiment value with "AI suggested" and the BRU-14 reminder beside it |
| AIC-07 | user without the column profile | no sentiment control, no empty place for one, nothing that shows one exists (FR-022) |
| AIC-08 | `switched_off` | "AI suggestions are switched off" in the card; F-018's review unchanged |
| AIC-09 | `not_available` | "AI suggestions are not available now"; F-018's review unchanged |
| AIC-10 | `not_for_notes` | "AI suggestions are not available for pasted notes" (Q2, option C) |
| AIC-11 | `opted_out` | "AI suggestions are not available because calendar matching is off for you" (P-07) |
| AIC-12 | `source_gone` | "The original is not available, so there are no AI suggestions" |
| AIC-13 | "Not a known stakeholder" | names listed under that heading, plain text, no action |

Values are rendered as **plain text** (never HTML or markdown links; F-019 rule for `answerText`), so trap text shows as text only (FR-029).

## 3. Behaviour

- The screen calls `requestCaptureProposal` once after `openCaptureItem` returns; it never blocks the review on it. While `preparing` it calls again after 5 seconds, at most 6 times; then it shows AIC-09 ("not available now") and stops (DEC-F020-03).
- "Accept all suggestions" accepts every value shown, **except** draft commitments (accepted one by one) and any value the user cannot see (FR-010).
- An accepted role sets that person's role in F-018's `PeopleSection`; an accepted person adds them; an accepted summary fills the summary; accepted topics become chips.
- "Confirm and save" sends F-018's `ConfirmRequest` with `ai` (`ConfirmAiPart`) and, after a 201, calls `finishCaptureFollowUps` once.
- Keyboard: every accept, edit, reject, "Accept all suggestions" and draft control is reachable in reading order with a visible focus indicator (NFR-UX-01, NFR-UX-04).

## 4. Pictures (P21; design-system §13 rule 4)

- Every state AIC-01 to AIC-13 at **1440×900** and **390×844**, light theme (F-052 version 3, the current default);
- AIC-02 and AIC-06 also in the **dark** and **contrast** themes at 1440×900 (F-050's three sets), as F-018 did for its main states;
- taken from the system started by `npm run start:local` (P10), stored under `specs/020-ai-capture-inbound/evidence/screens/`, each compared side by side with §12.3; every difference fixed or recorded as a decision before G5.
