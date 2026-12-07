# Release notes: Ask in plain English (F-028)

**Ready for review (G5). Draft.** Written from the code as built in this implement run. Simulated mode only; the real assistant in the sandbox is a person's run (`sandbox-handoff.md`). Nothing is set live.

## What a person sees

- An **Ask** button in the header (browser), in the Teams bar (`?host=teams`) and in the bottom bar on a phone. It opens a pane beside the page, or over it on a medium screen, or full width above the bottom bar on a phone.
- The person types a question, or picks one of three suggested questions, and gets one reply: an answer with the **AI** label and a link to each source (a hub record page), or one fixed message in plain English with no label.
- Questions and replies live in the browser's memory only. Closing the pane, signing out or reloading empties it. Nothing is saved in the browser's storage, the address or the logs.
- The pane never creates or changes a record. A request to change something shows `MSG-WRITE-REFUSED`.
- Keyboard, screen reader and the three widths work; the automated accessibility check found 0 violations in the browser and Teams forms at 1280, 1000 and 375 px. The independent audit is F-036's.

## What changed underneath

- A new reply value, **`declined`**, for off-topic questions and opinions about people: the body is exactly `outcome` and `requestId`, the same for every user, whoever is named. It carries through the assistant connector (CON-11), the ask route, the AI query entry and the ring-fence probe (which counts it as nothing given). It is a new value, not a message match, so a decline cannot be mistaken for an answer.
- A read route, `GET /api/v1/assistant/suggested-questions`, for the setting row `assistant.suggestedQuestions`.
- The synthetic pack: 79 assistant questions (5 off-topic, 6 opinion, 1 person-fact, 1 unverified-stakeholder, 1 rendering-plant), 25 seed files, one new record trap. **Pack version:** still `2.8.0` on this branch; the bump to the next free minor happens at the rebase before G5, with two directory reviews a person writes (implementation-notes.md, T007).
- The assistant configuration, version **`1.0.0`**, as a file in `assistant/` with a changelog. It is never read by code; a person loads it into the real agent in the sandbox.
- Edits to F-019's contracts and code, F-006's ring-fence surface list, F-010's shell and the shared web client, each listed under "Plan documents updated" in `implementation-notes.md` for its code owner to accept at G5.

## What is still simulated

The assistant, the record store, documents, identity and Teams are the mocks. The real agent, its model, its permission and its location are sandbox facts a person confirms (`sandbox-handoff.md`, T-HAND-01 to T-HAND-08). A real Teams client is a person's run.

## Not built, handed on

- **No search index or keyword search** (FR-027).
- **Document sources** are listed with a hub link, but the link opens a page only when F-024 merges (DEC-F028-06). **Partly met.**
- **The seven-year rule** for AI query entries is **not built and not claimed satisfied** (DEC-F028-07; proposed carrier F-036). **Partly met** for the declined entry.
- NFR-AI-09 (spend cap, F-034); NFR-AI-02 and NFR-AI-03 (F-036); NFR-AI-11 and NFR-AI-12 (a person at G7).

## Open items

OI-02 (the security lead's confirmation of DEC-F019-05) is open; its due gate moved to G5 and DEC-F019-05 stays fail-closed meanwhile. The `.dependency-cruiser.cjs` rule for `assistant/`, Spectral, `gitleaks` and the F-051 carrier note are hand-offs for a person (`implementation-notes.md`).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `specs/028-ask-in-plain-english/implementation-notes.md` | this run | not hashed |
| `assistant/hub-assistant.configuration.yaml` | 1.0.0 | not hashed |
