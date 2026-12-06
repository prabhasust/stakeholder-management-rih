# UI contract: the Ask pane (F-028)

**Ready for review (G3).** What a user and a test can rely on. Browser tests (Playwright) and component tests (Vitest with React Testing Library) find elements by role and accessible name first, and by `data-testid` only where a role is not unique (FE-34). Identifiers match `data-model.md` §5 to §7. Source: FR-001 to FR-009, FR-017, FR-028; FS §9.3, §9.4 S16, §9.5, §9.7, §9.8.

## 1. Opening controls

| Where | Element | Accessible name | `data-testid` | Replaces (F-010) |
|---|---|---|---|---|
| Header, browser (≥ 768 px) | `<button aria-expanded aria-controls="ask-pane">` | "Ask" | `header-ask` | the reserved `header-place-ask` |
| Teams bar (`host=teams`, ≥ 768 px) | same button | "Ask" | `teams-bar-ask` | nothing (new in the slim bar) |
| Bottom bar (< 768 px, browser and Teams) | same button | "Ask" | `bottom-bar-ask` | the reserved `bottom-bar-place-ask` |

Each shows the shared `ai` icon (`aria-hidden`) and the word "Ask". `aria-expanded` is `true` while the pane is open.

## 2. The pane

| Part | Element and role | Accessible name / text | `data-testid` |
|---|---|---|---|
| Region | `<aside id="ask-pane" aria-labelledby="ask-pane-heading">` (complementary landmark; not modal) | heading text | `ask-pane` |
| Heading | `<h2 id="ask-pane-heading">` | `ASSISTANT_PRESENTATION.name` with the `ai` icon (`aria-hidden`) | — |
| Close | `<button>` | "Close Ask" | `ask-close` |
| Suggested questions | `<ul aria-label="Suggested questions">` of `<button>` | each question's text | `ask-suggestion` |
| Question box | `<textarea>` with `<label>` | "Your question" | `ask-question` |
| Ask | `<button type="submit">` | "Ask" (disabled while a question is in flight) | `ask-submit` |
| Status (live region) | `<p role="status" aria-live="polite">` (visually hidden) | "Working on your question", "Answer ready", or the message text | `ask-status` |
| Working indicator | visible text | "Working on your question…" | `ask-working` |
| Exchanges | `<ol aria-label="Questions and replies">` of `<li>` | — | `ask-exchange` |
| Question (in an exchange) | `<p>` | the question as typed | `ask-exchange-question` |
| Answer text | `<p>` (string child only, `white-space: pre-wrap`) | the answer text | `ask-answer-text` |
| AI label | shared `AiLabel` | "AI" (word read by screen readers; icon `aria-hidden`) | `ask-ai-label` |
| Sources | `<ul aria-label="Sources">` of `<li><a href={link}>{title}</a></li>` | each source's title | `ask-source` |
| Message (non-answer reply) | `<p>` | the fixed message of `data-model.md` §6; no AI label, no source | `ask-message` with `data-message-id="MSG-…"` |
| Input message (pane's own check) | `<p id="ask-question-error">` linked by `aria-describedby` | `MSG-QUESTION-EMPTY`, `MSG-QUESTION-LENGTH`, `MSG-ONE-AT-A-TIME` | `ask-input-message` |

**Invariants a test checks on every reply**
1. The only `<a>` elements inside `ask-pane` are `ask-source` links (FR-005).
2. Inside `ask-answer-text` there is no element node at all: only text (FR-005, SC-010).
3. `ask-ai-label` appears in an exchange if and only if that exchange's reply is an answer (FR-004, FR-006).
4. No button, link or menu in the pane saves, sends, copies to a record, shares or changes anything (FR-007). The pane's only controls are: the suggestions, the question box, **Ask** and **Close**.

## 3. Layout by width (FS §9.7)

| Width | Layout |
|---|---|
| ≥ 1200 px | Beside the page in `.shell-body`; the page area narrows; both scroll on their own |
| 768 to 1199 px | Over the right side of the page, not modal; the page underneath still scrolls and takes input |
| < 768 px | Full width above the bottom bar, opened from `bottom-bar-ask` |

## 4. Keyboard and focus (NFR-UX-05)

- **Tab** order inside the pane: heading's Close, suggestions, question box, Ask, then exchanges' source links.
- **Enter** in the question box adds a new line; **Ctrl+Enter** (or **Cmd+Enter**) asks; the **Ask** button asks.
- **Esc** while focus is in the pane closes it.
- **Closing clears** (Close button or Esc): the exchanges are removed and any question in flight is cancelled, so opening the pane again shows it empty (DEC-F028-05; FR-008). Moving to another page does not close the pane.
- Opening moves focus to the question box; closing returns focus to the control that opened it.
- Every control shows the shared visible focus style (design tokens).

## 5. Fixed text

All fixed text is in `apps/web/src/features/ask/ask-messages.ts` (the `MessageId` list of `data-model.md` §6) and the labels above. No other string is shown by the pane, except the user's own question, the suggested questions, the answer text and source titles.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/baseline/functional-spec.md` (§9.3 to §9.8) | v1.5 | `40af607252ed` |
| `apps/web/src/features/shell/components/Header.tsx` (observed only) | merged F-010 | `10e1456e5074` |
| `apps/web/src/features/shell/components/BottomBar.tsx` (observed only) | merged F-010 | `5716740f2303` |
