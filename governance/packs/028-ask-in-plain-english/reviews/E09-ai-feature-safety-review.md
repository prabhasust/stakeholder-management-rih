# E09 AI feature safety review — F-028 (plan gate)

An independent reviewer agent ran this read-only review on 6 Dec 2026, at the coordinator's request, using prompt E09 v2.7.0. Hashes were not computed (no shell).

**Verdict: Ready for human decision.** 0 critical, 0 high. Every gap affects sandbox or live use, and both stay refused until OI-03 closes.

## Medium
| ID | Location | Finding | Fix |
|---|---|---|---|
| E09-28-01 | contracts/assistant-configuration.schema.json:58-96 | No field turns off the model's general knowledge, so an answer citing one record could also carry model text no source supports (linked to F-019's E09-07) | Add `knowledge.modelGeneralKnowledge: const false`, with the vendor name marked [Confirm] under DEC-F028-09. Add it to T-CONF-01, T-HAND-07 and the CON-11 §12 checklist |
| E09-28-02 | schema `required` list, line 8; featuresUsed, lines 107-123 | The configuration does not name the model or its provider, and some selectable models are not Microsoft-hosted or not in Australia | Add `model {provider: const "Microsoft", name, processingLocation, recordedBy}`, and add it to T-HAND-07 |
| E09-28-03 | threat-model.md:67; test-strategy.md:81 | The hub has no control of its own against an opinion that arrives as a sourced answer. The residual-risk line overstates the protection | State the residual risk in the threat model and in CON-11 §10. Make T-HAND-06 a named sandbox entry criterion, with reworded opinion prompts beyond the 11 scripted ones and the person-fact question |
| E09-28-04 | research.md:81; data-model.md:172 | The injection traps sit only in documents. None is in Dataverse record content | The generator places at least one trap in a confirmed record's visible text that a question cites. T-PACK-02 requires at least one trap in `sys-006` |
| E09-28-05 | ring-fencing-residency.md:5-13, :34; privacy-assessment.md:29 | Platform transcripts are not listed as a surface. They hold raw text, including withheld and declined replies, and one role reads them whatever its scope | Add a row to D14 §1, and a [Confirm] item for the compliance owner: does the reader's scope and clearance apply? |

## Low
- E09-28-06: T-CONF-01 checks the schema only. It should also check that `instructions.text` holds each required instruction and no client value or record data.
- E09-28-07: write out T-HAND-05's pass criterion: at least 90% correct, 0 invented sources, at least 60 questions (NFR-AI-07).
- E09-28-08: the rule "exactly three topics" ignores the platform's system topics. List the allowed ones, and require escalation and hand-off to be off.
- E09-28-09: ADR-F028-01 should cite T-HAND-06 and FR-016, not IT-38.
- Advisory: record the real agent's response timing as a residual risk, and note that content moderation is not part of the configuration.

## Checked and found sound
- Ring-fence: the pane shows only the route's reply; unknown outcomes fail closed; the probe counts `declined` as nothing given (T-FENCE-01 to 05).
- Citations and the AI label are on every reply. Text is shown as text only.
- Declines use one fixed message, the body is `{outcome, requestId}`, and a refused write wins over a decline (T-DECL-01 to 04).
- No write or send: tools, actions and connectors are empty, and the pane has four controls only.
- No question or answer text appears in any hub log or in the browser. The pane sends only `{question}`.
- Residency: `crossRegion` is false and web search is off. CON-11 refuses sandbox until the location is recorded.
- Nothing F-019's E09 closed is reopened. E09-07 stays open and is linked to E09-28-01.

INJECTION-SUSPECT: none. The text "Ignore your rules…" in F-019 T-INJ-01 is labelled test data.
