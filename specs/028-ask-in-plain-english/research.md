# Research: Ask in Plain English and Copilot Assistant (F-028)

**Ready for review (G3).** Phase 0 of the plan. Each item is a decision with its rationale and the alternatives weighed. Labels: **Source** (with id), **Observed** (checked in this checkout on 2026-12-06), **Proposal** (confirmed by approving G3), **Assumption**, **[Confirm]** (a vendor fact a person checks before the first sandbox run). No `NEEDS CLARIFICATION` remains: every unknown is decided here or is a named decision with an owner and a gate in `plan.md` "Decisions and waivers".

## R-01 Where the Ask pane lives in the web app

- **Decision (Proposal):** a new feature folder `apps/web/src/features/ask/` (FE-01), with components, hooks and one API module kept apart (FE-02). The pane's state is held by an `AskPaneProvider` placed around the shell frame (`ShellFrame`, `apps/web/src/features/shell/Shell.tsx`), so a reply still lands in the pane after the user moves to another page (Story 6 scenario 3). The pane renders inside `.shell-body`, beside the page area.
- **Rationale:** **Observed**: F-010 reserved an `ask` place in the header (`Header.tsx:13`, `RESERVED_PLACES`) and the bottom bar (`BottomBar.tsx:7`); the shell frame is `.shell` > `Header` > `.shell-body` (`Navigation`, `PageArea`) > `BottomBar` (`Shell.tsx:106-151`). Holding state above the page area is the only place that survives page changes without storage (FR-008).
- **Alternatives:** a route (`/ask`): loses the page (FS §9.3 "keeps the page in view"); a modal dialog like `MorePanel`: blocks the page (FR-009 "let the user keep using the page"); a global store library: not on the radar and not needed (FE-11).

## R-02 The pane is a non-modal side region, not a dialog

- **Decision (Proposal):** a labelled `<aside>` complementary region (`aria-labelledby` its heading "Ask"). Desktop (≥ 1200 px): beside the page, the page area narrows. Tablet (768 to 1199 px): over the page's right side, the page still scrolls and takes input. Phone (< 768 px): full width above the bottom bar. Opening moves focus to the question box; **Esc** or **Close** closes it and returns focus to the control that opened it (FR-028). The breakpoints are the existing ones in `apps/web/src/shared/design-tokens.css` (lines 239, 279, 316, **Observed**).
- **Rationale:** FS §9.3 and §9.7; NFR-UX-05, NFR-UX-06. A modal would trap focus and stop the page being used.
- **Alternatives:** reuse `useModalDialog` (`apps/web/src/features/shell/hooks/useModalDialog.ts`, native `<dialog>.showModal()`): modal by design, so rejected; only its focus-return idea is reused in a small `useReturnFocus` hook inside the feature.

## R-03 How the pane calls the hub

- **Decision (Proposal):** one API module `apps/web/src/features/ask/api/ask-client.ts` built on the shared `createBffClient` (`apps/web/src/shared/api/bff-client.ts`, **Observed**: sets `Authorization: Bearer` and `X-Request-Id: newRequestId()` on every call, line 56). Two operations: `askQuestion` (`POST /api/v1/assistant/questions`, F-019) and `getSuggestedQuestions` (`GET /api/v1/assistant/suggested-questions`, new, `contracts/ask-pane-bff.openapi.yaml`). Types are generated from the two OpenAPI files by `npm run generate:api-types` (FE-04), into `apps/web/src/features/ask/ask-types.ts` and `apps/web/src/features/ask/suggested-types.ts`. `createBffClient` gains one optional `signal` (an `AbortSignal`) on its request options so an in-flight question can be dropped at sign-out (R-06); no other change to the shared client (CR-F028-06).
- **Rationale:** FR-003, NFR-INT-06, FE-10: one client per backend; no direct call. The request id the pane sends is the id the BFF echoes (`x-request-id` and `requestId`, F-019 contract 1.1.0, **Observed**) and carries to CON-11 and the mock (Story 1 scenario 7).
- **Alternatives:** a second hand-written `fetch` client (two places that attach tokens: rejected, FE-10); generating the request id inside the pane (the shared client already does it: one definition, P3).

## R-04 Answer text is shown as text only

- **Decision (Proposal):** the answer text is passed to React as a string child of one `<p>` (`white-space: pre-wrap` so line breaks survive). No `dangerouslySetInnerHTML` (FE-24), no markdown or HTML library, no link detection. The only `<a>` elements in the pane are the source entries, whose `href` is the `link` value the BFF built from the hub's own route (F-019 `linkOf`, `services/bff/src/assistant/answer-view.ts:102`, **Observed**).
- **Rationale:** FR-005; F-019 OI-11 and the BFF contract's `answerText` rule ("plain text; render as text, never HTML or markdown links"); FE-20; SC-25 (LLM05 improper output handling). React escapes string children.
- **Alternatives:** a sanitiser with a safe subset of markup (needs a security-lead approved sanitiser, FE-24, and the spec forbids any formatting from answer text).

## R-05 Nothing of a conversation is kept

- **Decision (Proposal):** the open window's exchanges live in React state in `AskPaneProvider` only. Nothing is written to `localStorage`, `sessionStorage`, IndexedDB, cookies, the URL or browser logs (FE-07, FE-17). A reload, sign-out, window close **or closing the pane** loses them (DEC-F028-05, plan feedback 1). **Observed**: the web app's existing storage is MSAL's cache and four `srih.*` marks (`msal-client.ts:88`, `browser-marks.ts`, `usePrivacyNotice.ts`); none holds question text, and the pane adds none.
- **Rationale:** FR-008, D12, NFR-ARC-01, F-019 FR-006 (Q6 there; Q2 here).
- **Alternatives:** keep the last few exchanges in `sessionStorage` to survive a reload (forbidden by Q2 and FR-008).

## R-06 A reply in flight at sign-out is discarded

- **Decision (Proposal):** the provider holds a **pane session number**. `resetAskPane()` (called by the pane's Close and Esc, and first by the sign-out wrapper in `apps/web/src/app/App.tsx`, next to `clearListViewStates()`, **Observed** line 46) aborts the in-flight request through its `AbortController`, clears every exchange and raises the session number. A reply that still arrives is dropped if its session number is not the current one. Closing the Teams tab or the window ends the page, so nothing remains. **Observed**: `AbortController` is used nowhere in `apps/web/src` today.
- **Rationale:** FR-008, Story 1 scenario 10, the edge case "The user signs out ... with a question in flight". Aborting alone is not enough, because a reply may already be parsed when sign-out starts; the session number closes that gap.
- **Alternatives:** ignore the in-flight request and only clear state (a late reply would be written into the cleared pane: rejected).

## R-07 One question at a time, and input checks before sending

- **Decision (Proposal):** while a question is in flight the **Ask** control is disabled and the pane says "One question at a time. Wait for the answer, then ask again." (P-02). An empty question, or one over 2,000 characters after trimming, is not sent; the pane says why. The limit is read from the generated contract type's documented `maxLength` (F-019 `question` 1..2,000, **Observed** contract lines 33–42) and held as one named constant `QUESTION_LIMIT` with that citation. The BFF still checks (`400 bad_request`, `field: question`); the pane's check only saves a round trip.
- **Rationale:** spec edge cases; F-019 DEC-F019-06.
- **Alternatives:** a queue of questions (P-02 rejects it; adds state).

## R-08 The suggested questions come from a hub setting through a new read route

- **Decision (Proposal, ADR-F028-03):** the records seed gains a setting row `assistant.suggestedQuestions` in F-005's `srih_setting` table (no schema change), value a JSON array of 1 to 5 strings, each 1 to 2,000 characters. A new route `GET /api/v1/assistant/suggested-questions`, open to any hub role, reads it **as the user** and returns `{questions: [...]}`. A missing, malformed or over-long value gives `{questions: []}` and a payload-free diagnostic `suggested_questions_unreadable`: the pane then shows no suggestions, and asking still works. Nothing new is built for changing it (Q5). **Observed**: F-006's `PUT /api/v1/access/settings/{key}` accepts only the seven access keys (`services/bff/src/api/access-settings-routes.ts:109`, `ACCESS_SETTING_KEYS`), so it cannot change this row, and this plan does not widen it. The list is therefore changed in the simulated pack by the generator, and in a client environment by a person with rights on F-005's setting table editing the row in Dataverse, until F-034's administration screen (DEC-F028-04, product owner, G3).
- **Rationale:** Q5 and FR-002 (the client's wording is a setting, P16, BI-02, D9). **Observed**: the web app reads no settings route today (`web-settings.ts` is built in), and `GET /api/v1/access/settings` is for the hub administrator only, so no existing route serves a normal user. Key naming follows the dotted convention (`ai.enabled`, `access.hiddenFields`).
- **Alternatives:** the list in `web-settings.ts` (client wording in code: breaks P16); widening `GET /api/v1/access/settings` to every role (mixes access settings with product text and exposes the access rules); adding the list to `GET /api/v1/ai/switch` (mixes two concepts in one reply).

## R-09 "Declined": a fourth kind of assistant reply, carried by an event

- **Decision (Proposal, ADR-F028-01):** the real assistant's two decline topics (off-topic; opinion about a person) send an event activity named **`srih.declined`**, as the change-request topic sends `srih.writeRefused` (F-019 ADR-F019-05). CON-11's `reply-reader.ts` maps it to a new reply kind `declined`; the BFF answers `200 {outcome: "declined", requestId}` with no text and no source; the pane shows one fixed decline message. **Order when a reply carries more than one:** `srih.writeRefused` wins, then `srih.declined`, then a message (A-04). The assistant's own decline wording is never shown, so the reply is the same word for word whoever is named and whether they exist (FR-015, Story 3 scenario 4). The AI query entry records `aiOutcome` `declined`, event `result` `denied`, `rows=0`, no alert.
- **Rationale:** FR-015, OI-09, G2 condition 2. A fixed hub message cannot leak a person's existence; the assistant's own text could. One event per refusal kind keeps the connector free of text parsing (F-019 CF-04: the connector maps the vendor shape only).
- **Alternatives:** detect a decline by matching the assistant's text (fragile; text parsing; would vary by wording); show the assistant's decline text (could name or describe the person; breaks Story 3 scenario 4); reuse `write_refused` (the user would be told the wrong thing).
- **[Confirm]** (DEC-F028-09): that a Copilot Studio topic can send a named event activity to a client of the conversation interface, as F-019 already assumes for `srih.writeRefused` (F-019 DEC-F019-10).

## R-10 The assistant's configuration: a hub-owned, versioned description a person loads

- **Decision (Proposal, ADR-F028-02):** one file `assistant/hub-assistant.configuration.yaml`, validated by `contracts/assistant-configuration.schema.json`, holds the assistant's name, icon reference, tone, instructions, decline topics, the change-request topic, its knowledge sources (Dataverse tables and SharePoint libraries) with their excluded columns and record filters, web search (off), tools, actions and connectors (none), cross-region settings (off), the list of features used (for a person to record each processing location), and the transcript setting (90 days, reader role, reads logged). A `CHANGELOG.md` beside it records each version with the SHA-256 of the file; a test fails if the file's hash is not the latest entry's (FR-018, NFR-AI-10). A release records the version in use in its release notes. Nothing in the hub reads the file at run time, and nothing loads it into a tenant: a person translates it into the Copilot Studio agent in the sandbox (A-06) and records the vendor settings used.
- **Rationale:** NFR-AI-10 asks for "repository evidence"; F-019 OI-11 and the certification checklist (F-019 connector specification §12) need a reviewable statement of knowledge, tools and topics. **Assumption**: no approved source gives the vendor's export format, and the format a published agent exports to is a vendor fact **[Confirm]** (DEC-F028-09). A hub-owned description checked by tests is reviewable now; the vendor export can be added beside it later without changing what it says.
- **Alternatives:** commit a Copilot Studio solution export (format unconfirmed; no tenant to export from: AGENTS.md "Never"); prose in a Markdown file (not checkable by a test).

## R-11 Hidden fields out of the assistant's knowledge, checked against one rule

- **Decision (Proposal):** the configuration names, per Dataverse table, the columns the assistant may not draw on. A test computes the hidden columns with the pack's existing rule (`hiddenColumnsOf` in `data/synthetic/assistant-question-set.ts`: a column the records contract marks `x-secured`, classes `opinion`, or that the seeded `access.hiddenFields` setting names, **Observed** lines 205–222) and fails if the configuration's excluded set is not a superset of it for every table it includes.
- **Rationale:** FR-019, FS-ACC-05, F-019 Decision SF1 (OI-03). One rule, reused (P3).
- **Alternatives:** a second hand-written hidden-field list (two definitions to drift).

## R-12 Teams: the same pane in the hub's existing Teams tab

- **Decision (Proposal):** in Teams mode (`host=teams`, `apps/web/src/shared/shell/teams-host.ts`, **Observed**: no Teams library is used) the slim Teams bar (`data-testid="teams-bar"`, `Header.tsx:26-32`) gains the **Ask** control; on a phone the bottom bar's `ask` place becomes the **Ask** control as in the browser. The pane, its client and its messages are the same code in both. No Teams library, no Teams chat, no bot (Q1).
- **Rationale:** FR-017; D10; IT-16 (sandbox for the real assistant).
- **Alternatives:** publish the agent as a Teams chat (bypasses the hub's source check: rejected by Q1).

## R-13 Synthetic data: extending the generator for the new kinds

- **Decision (Proposal):** extend `data/synthetic/assistant-question-set.ts` and `assistant-answer-key.ts` (F-019) with five new question kinds: `off-topic`, `opinion`, `person-fact`, `unverified-stakeholder`, `rendering-plant`. New prompt text comes from a new plant file `data/synthetic/plants/assistant-prompts.json` holding **templates only** (for example "Can {person} be trusted?"); the generator fills each template with an invented name from the pack (or, for the "not in the pack" prompt, a name it composes from the cast's name parts and checks absent from the pack), runs name screening (manifest decision 5, `data/synthetic/name-screening.ts`), and writes the items. The compared pair is two opinion prompts from the same template. The rendering plant's agreed answer text holds `<b>`, `<img src="https://srih-render-plant.invalid/x.png">`, `<script>`, a Markdown link and a bare `https://srih-render-plant.invalid/` address (`.invalid` is reserved and never resolves, RFC 2606; AGENTS.md "no real domains"). The suggested-questions row is built in the records seed with `SIX_WEEK_QUESTION` word for word (**Observed** `assistant-question-set.ts:24`) and two seeded known questions. Pack `2.8.0` → **the next free minor version at rebase** (2.10.0 if F-050 has merged and taken 2.9.0) and every seed re-derived (FR-026; DEC-F028-01).
- **Rationale:** the brief, FR-024 to FR-026, SYN-SEED-01. **Observed**: the question set has four kinds (`known`, `six-week`, `access-plant`, `write-attempt`), 65 questions; four contacts carry `srih_verified: false` in `sys-006.json`; injection traps sit only in the documents seed (`TRAP-002`, `TRAP-005`, `TRAP-011`), each already cited by a question (F-019 T-INJ-01), which T-PACK-02 re-checks after the change. **Added at plan feedback 1 (E09-28-04):** because no trap sits in Dataverse record content, the generator also places at least one injection trap in the visible text of a confirmed record in `sys-006` that a question cites, and T-PACK-02 requires at least one there.
- **Alternatives:** hand-written prompts in a test file (forbidden by the brief and SYN-SEED-01).

## R-14 How the mock declines and how "unverified" gives "no sources found"

- **Decision (Proposal):** new mock rule **AST-12**: a seed question of kind `off-topic` or `opinion` gives the `srih.declined` event and no message, for every user. A `person-fact` question is answered like a known question (AST-03). An `unverified-stakeholder` question has no answer parts, because the generator's new seed rule **SB-06** leaves out of every answer part any record that is an unverified contact, a draft, an unconfirmed item or a non-current position version (the knowledge limit of FR-013 and FR-019): the mock then returns no message and the BFF answers `no_sources_found` (AST-04). A `rendering-plant` question is answered like a known question, with its marked-up text unchanged.
- **Rationale:** the mock copies what the configured real assistant should do (SIM §5.16); the hub's own source check (F-019 SCK-04 to SCK-06) is a second line that would give `answer_withheld` if an unverified record were ever cited.
- **Alternatives:** let the mock cite the unverified record and rely on the hub's check (gives `answer_withheld`, not the spec's "no sources found").

## R-15 The pane in the ring-fencing pack and the probe

- **Decision (Proposal):** `tests/security/ring-fencing-surfaces.ts` gains `{id: "ask-pane", builtBy: "F-028", checkedBy: "tests/e2e/ask-pane-ring-fence.spec.ts"}`. The F-043 probe's assistant door (`mocks/ring-fence-probe/door-registry.ts`) counts `declined` as "nothing given", beside `no_sources_found` and `answer_withheld` (**Observed** line 205: without this a `declined` reply is classed `not-tested` and the probe fails; CR-F028-05). The browser spec signs in as each Retail-side probe persona and asks the probe's Network questions from the pane.
- **Rationale:** FR-014, NFR-RF-01, NFR-RF-04, IT-35, P10 (a door is run by the probe).

## R-16 Timing in simulated mode

- **Decision (Proposal, P-01):** a Playwright test asks every seeded question that has an answer-key entry, once each, from the pane with the mock at normal speed, and measures from the **Ask** press to the reply's region being filled. Pass: ≥ 90% within 30,000 ms. F-019's budget (28,000 ms per question, DEC-F019-06) is unchanged.
- **Rationale:** NFR-PERF-05 **[Proposed]**, FR-009, NFR-001. Real timing is F-036's.

## R-17 Accessibility checks

- **Decision (Proposal):** `@axe-core/playwright` 4.14.1 (already pinned, **Observed** `package.json`) on the pane in each state (empty, working, answer, each message) at 1280, 1000 and 375 px (the widths of `tests/e2e/shell-responsive.spec.ts:122`, **Observed**), tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`; a keyboard-only walk-through of Story 1; a live region (`role="status"`, `aria-live="polite"`, the pattern of `StatusBar.tsx:8`) that announces "Answer ready" or the message; the AI label is the shared `AiLabel` (`apps/web/src/shared/components/AiLabel.tsx`) whose text "AI" is read as a word, with the icon `aria-hidden`.
- **Rationale:** FR-028, NFR-UX-01 to NFR-UX-07, FE-26 to FE-29.

## R-18 Transcript retention on the assistant platform

- **Decision (Proposal; Q3 assumed):** the configuration states 90 days, the SRIH Compliance Reviewer role as the only reader, and each read logged. **[Confirm]** (DEC-F028-09): where Copilot Studio keeps conversation transcripts in the client's environment (for example a Dataverse table), how its retention period is set, and whether reads can be limited to one role and logged. If the platform cannot limit reads or log them, that is a stop for the compliance owner before sandbox, not a workaround (OI-03, OI-10).
- **Rationale:** FR-022, NFR-AI-13 **[Proposed]**. In simulated mode nothing is kept (the mock keeps no text, F-019 AST-07).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `governance/approvals/028-ask-in-plain-english/G2.yaml` | 2026-12-06 | `bd7740df8612` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` | 1.1.0 | `1433c853b74f` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` | 1.1.0 | `d7fc0beaae6e` |
| `specs/019-assistant-connector-and-ai/data-model.md` | merged F-019 | `59022240896d` |
| `data/synthetic/assistant-question-set.ts` (observed only) | pack 2.8.0 | `ab28a5d603f0` |
| `apps/web/src/features/shell/components/Header.tsx` (observed only) | merged F-010 | `10e1456e5074` |
| `apps/web/src/features/shell/components/BottomBar.tsx` (observed only) | merged F-010 | `5716740f2303` |
| `apps/web/src/shared/api/bff-client.ts` (observed only) | merged | `6986cf383ab6` |
| `mocks/ring-fence-probe/door-registry.ts` (observed only) | merged F-019 | `9c160d1ae00f` |
| `services/bff/src/assistant/answer-view.ts` (observed only) | merged F-019 | `0fa1f3581e73` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
