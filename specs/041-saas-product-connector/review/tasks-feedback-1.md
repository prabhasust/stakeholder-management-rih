# tasks gate feedback #1

Tasks gate decision for F-041, pass 1 review, product owner (also security lead under WVR-001), 8 Dec 2026. **Not approved.** Fix the three blocking findings and the "worth fixing" items below, then return to this gate.

## Size
- 49 tasks is over the 40 limit. **Keep F-041 as one feature**: splitting a connector would leave a half-built connector with no send-back, held-aside or webhook path. The size is accepted at approval, as for F-050 and F-023. Do not add tasks beyond what the fixes below need; fold a fix into its existing task where you can.

## Blocking
- **B1, T022 / T-SEND-03, "nothing is sent on its own" must be able to fail.** Run it with the test-only approved list and the seed-backed reader, so a send the hub started itself would reach the mock. Assert from run history that both SaaS jobs ran (add `saas-webhook-readback` at T031). Record it as a regression guard with a mutation: a job that creates its own send request. Add T-SEND-03 to the tests that use the test-only list.
- **B2, T008 / T010 / T-MCK-03, the mock's scope and sensitivity rule needs a refusal test.** Start the mock on a temporary seed copy (or test settings) holding one ring-fenced item, one `restricted` item and one item outside `serviceIdentityScopes`. Assert a read returns none of them and does return a normal record, and that offering the ring-fenced title gets `403`. The committed seed stays as it is.
- **B3, T022 / T024, kept replies on the send route (constitution P7).** After an accepted send, the **same user**, no longer a hub administrator, repeats the same key and body and gets `403` with an `access.denied` event. Add the same case for a kept `422`.

## Worth fixing (all accepted)
- T014: the answer-key isolation scan must also match the main answer key; add `packages/` to its folders.
- T-WH-03, T-WH-04: assert the log line and the `access.denied` event (SC-003).
- T016 / T-DCF-04: an unreadable ring-fenced scope setting and an unknown source sensitivity are treated as most restrictive; nothing is sent.
- T028: a missing or empty webhook secret stops start-up or refuses every delivery (threat EP-01).
- T043: add a client-side mutation to T-TLS-01.
- T023, T041: apply T-CTR-01 (undeclared properties refused) to the `/changes` and `/health` replies.
- T024: the send route adds body comparison (`409`) and a wait for a concurrent repeat; the shared idempotent-replies helper does neither.
- DEC-F041-OI01, -OI02, -REG and -DC02 are now in `governance/decisions/DECISIONS.md` in the main checkout. T001 compares the plan with them once they reach this branch; until then cite the G3 record.
