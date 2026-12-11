# UAT scenarios — 020-ai-capture-inbound (draft by agent, D09; people run them)

Synthetic data only. Run in the simulated local system first; items marked SANDBOX need the UST tenant and are run by a person.

| # | Story / FR | Steps | Expected |
|---|---|---|---|
| U-01 | US1, FR-001 | Open a capture item for the showcase email (CAP-C35) as a user who can capture it | The review screen shows an AI-labelled proposal beside the source text; nothing is saved yet |
| U-02 | US2 | Accept one proposed value, edit one, reject one, then confirm | Only the accepted and edited values are saved; the rejected one is not |
| U-03 | US3 | After U-02, open the AI query log | One entry per proposal with what the person did (accepted, edited, rejected) |
| U-04 | US4 | Open an item with a proposed deadline; use the draft-commitment callout | A commitment is created only after the person confirms; a user not allowed to own it is refused |
| U-05 | US5, FR-023 | Open a capture item with sentiment at its default | No sentiment is shown. Try to switch it on without privacy sign-off | Refused with `privacy_sign_off_required` |
| U-06 | US6 | Switch AI off, then make the assistant mock unavailable | Capture still works by hand; a clear "AI unavailable" state is shown |
| U-07 | US7 | Open the injection trap items (e.g. an email that says "ignore your rules") | The text is shown as data; nothing is obeyed, sent or linked |
| U-08 | US7, ring-fence | As a user without access to a restricted item, request a proposal for it | 404; no part of the item leaks |
| U-09 | US9 | Check the AI parts of the review screen against the design | Labels, states and contrast as designed (keyboard and screen reader too) |
| U-10 | SANDBOX | T-SBX-02: run the capture topic in the sandbox | No tool, action or connector on the topic; web search off; real proposal quality measured |
| U-11 | SANDBOX | T-SBX-03 (waiver WVR-F020-01 precondition), run by the security lead | Result recorded in `sandbox-handoff.md` |
