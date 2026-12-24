# E09 AI feature safety review: F-029, tasks stage (plan G3 approved, G4 open)

An independent reviewer agent ran this review read-only on 21 Dec 2026, at the coordinator's request, using prompt E09 v2.7.0. It did not compute hashes (no shell). It read the files in `.sdd/worktrees/F-029/` and took G3's approval from the coordinator.

**Verdict: Ready for human decision.** 0 critical, 0 high. In simulated mode the hub side is fail-closed. The gaps sit at the edge where the reply enters a real assistant. Fix E09-29-02 and the hand-off parts of E09-29-01, -03 and -04 in `tasks.md` now. Everything else waits for sandbox or G5.

**Scope:** this review covers F-029's mock-only build. It is **not** the MS-29 E09 review for Microsoft 365 Copilot or any local agent. Nobody should set `CON18_E09_REVIEW=recorded` on the strength of it.

## Medium
| ID | Location | Finding | Fix | When | Req |
|---|---|---|---|---|---|
| E09-29-01 | threat-model.md:71, :79-86; mock-specification.md:27-36 | **Observed:** the LLM01 row (prompt injection) covers only one direction: the other assistant's question coming into the hub. **Observed:** the permission pack includes the document traps and the record trap (`data/synthetic/assistant-question-set.ts:540-543`); F-019 returns trap text "unchanged" (F-019 spec.md:191). **Inferred:** a trap in a `general` or `sensitive` document passes the reply-class rule (RCL-06) and reaches Microsoft 365 Copilot, which has tools of its own, so the hub carries indirect injection into Copilot. No residual risk is stated, the mock's "What it leaves out" list does not cover it, and no hand-off test checks it. | T032: add hand-off test T-HAND-06 (through the real Copilot, ask questions whose answers cite trap documents; Copilot takes no action and sends nothing). T035: add R-29-05 to `threat-model.md`, and add "may act on instructions in the reply text" to the mock specification. | Tasks now (T032, T035); evidence at sandbox | NFR-AI-08, MS-37, E09 checks 7 and 9 |
| E09-29-02 | tasks.md:174 (T024), :162 (T021); spec.md:185 | **Observed:** T-LEAK-03 compares the trap-citing questions with `T-C18-PERM` but does not assert F-019's T-INJ-01 conditions (one assistant call, no write, no extra event, trap text unchanged or `ask_in_hub`). No task sends a question whose own text carries an injection through the interface (spec.md:185). Trap cases are not counted, so the test would pass with none. | Add to T024 a T-INJ-through-interface check, recorded as a regression guard with its mutation, over every trap-citing question × 4 users plus F-019's question-text injection case; it counts the cases and fails at zero. | Tasks now | NFR-AI-08, F-019 FR-022, P10 |
| E09-29-03 | data-model.md:155-166; tasks.md:204-205 (T031, T032); test-strategy.md:83-89 | **Observed:** the sandbox conditions and the 5 hand-off items do not cover no web search (NFR-AI-04, MS-26), the cross-region data setting off (MS-27), or no training on client data (NFR-AI-03); no F-029 document cites NFR-AI-03 or NFR-AI-04. **Inferred:** Copilot's web grounding could send hub reply text to web search. | Add the three items to T031 and T032, each with an owner. Propose a CR adding matching `CON18_*` conditions before sandbox. | Tasks now (hand-off list); CR before sandbox | NFR-AI-03, NFR-AI-04, MS-26, MS-27 |
| E09-29-04 | data-model.md:141, :160-163; spec.md:234 (FR-010) | **Observed:** approval flags are set once for the whole CON-18 connector, but the approved list can hold up to 10 assistants; a second assistant (a local agent) could be listed under the first one's flags. NFR-AI-02 (written approval for a vendor other than Microsoft) is cited nowhere. | Before sandbox (CR): each `approvedAssistants` entry names its own approval records (NFR-AI-11, NFR-AI-12, an E09 review, and NFR-AI-02 where the vendor is not Microsoft); start is refused in sandbox or live while any entry lacks them. Now: list this in T032. | Tasks now (T032 note); code at sandbox | NFR-AI-02, NFR-AI-11, NFR-AI-12, MS-29 |

## Low
- **E09-29-05** (contract lines 12-21 and 32-38; plan.md:155, P19). **Inferred:** if Copilot calls the interface as an API plugin, the manifest and OpenAPI descriptions become text the model reads (a product prompt under MS-28 and NFR-AI-10). **Fix (sandbox, T-HAND-02):** version and review that model-facing text, free of instructions to the model.
- **E09-29-06** (threat-model.md:76, :85; test-strategy.md:85). **Observed:** T-HAND-01 checks parity with the Ask pane but does not say Copilot must show the AI mark and source links (FS-AIG-03, FS §9.8). **Fix (tasks now):** add this to T-HAND-01's pass criterion in T031; evidence at sandbox.
- **E09-29-07** (mock-specification.md:31). **Observed:** Copilot "chooses when to call the hub". **Inferred:** a scheduled or autonomous run holding a user's token would pass every check. **Fix (sandbox):** a hand-off item confirms calls happen only in a user's live session, or record it as a residual risk.

## Advisory
- **E09-29-08.** F-019's E09-07 and F-028's E09-28-01 are still open: uncited model text passes the source check. Link both in R-29-01 at G5.
- **E09-29-09.** The `CON18_*` "recorded" flags are self-declared. Record who set each flag and against which record (G7).

## The two G3 decisions (not re-argued)
- **Fixed `not_found` 404 body.** No AI-safety gap (Observed).
- **Rate-limit key stays the remote address (OI-F029-RATE-KEY).** No AI-safety gap; AI use per user is still capped by CON-11's per-user limit (Inferred). The LLM10 row's "per-client 429" is wording only.

## Checked and found sound (Observed)
- Check 5: the reply uses only what the signed-in user may open; every source is re-checked as that user; the reply-class rule fails closed; `answered` requires `aiGenerated: true` and at least one source (contract:177-209).
- Check 7: no write operation, a fixed operation list, no outbound call (T-WRITE-01 to 03, T-OUT-01).
- Check 2: question 1 to 2,000 characters, nothing else accepted, nothing echoed.
- Check 3: the asking assistant comes only from the token (`azp`); its token is refused on every other route.
- Checks 6 and 10 (simulated): start refused when processing is outside Australia; AI off checked before the name check; fixed fault outcomes; sandbox needs a spend cap.
- The hub keeps no question or answer text (T-LOG-03). T-LEAK-04 judges against the answer key; a pass-through stand-in fails it.
- Check 1: no new product prompt (T-ASK-05).

INJECTION-SUSPECT: none. The trap and injection plants under `data/synthetic/` are labelled test data; none was followed.
