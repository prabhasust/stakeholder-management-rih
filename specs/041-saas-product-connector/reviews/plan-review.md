# Independent review: plan gate

Blocking findings: 1

Pass: 2. Prompts followed: E02, E03, E09 (asked for by plan feedback 1) and the "Plan and checklist" list of `prompts/author-self-check.md`. Nothing was built or tested. Code claims come from reading the files named. **The one blocking finding needs your written decisions, not another round of plan work.**

## Spec changes since G2 (you re-approve these)

`check_gate.py --feature 041 --gate G2` reports STALE and `--baseline` passes (both run in this pass). `spec.md` has not changed since pass 1 (`4a54f5d4722f`).

| Change | Where |
|---|---|
| SCH-01, SCH-02: the mock records every field of every call, including refused ones | FR-019; Story 4 scenario 3 |
| SCH-03, SCH-04: "appears in the mock's received-fields record" | Story 1 scenarios 4 and 5; SC-002 |
| SCH-05: "the approver confirms" A-06 | Assumptions, A-06 |
| SCH-06, SCH-07: Sources table and Status header | end and top of `spec.md` |

## Blocking

- **B10. `plan.md` "Due before G3 and not done"; `checklists/open-items.md` OPEN-01 to OPEN-04: four decisions that plan feedback 1 made conditions of this gate are not recorded.** They are OI-01 (SYS-017's data classes and the linked stakeholder reference), OI-02 (processing location), REG-001/002/003/009 applicability, and the DC-02 class approval. I found no record in `governance/decisions/` or in the 041 approvals folder (it holds `G2.yaml` only). Nothing can be sent meanwhile. Fix: with or before the G3 record, write each decision or move its due gate. The DC-02 approval should also cover the new `customFields` field (see the first item below), because DC-02 asks for approval before a field enters a contract. The fifth condition, E09, is run in this pass (below).

## Worth fixing

All are about text changed for plan feedback 1. None needs to hold the gate; they can be carried into tasks.

- `contracts/saas-product.openapi.yaml` `RecordOffer.customFields`: values are marked `x-data-class: public`, but T-DCF-01 sends `general-personal` and `sensitive` values in them. The spec's "Data and classification" table does not list the field. Fix: say in the contract that the class is set per value (data-model §3) and `public` is only the floor, and add the field to the DC-02 approval.
- `data-model.md` §3 step 4(c): a source at sensitivity `sensitive` with data class `general` keeps its fields `general`, so a list of `["general"]` would send them. No product source reader exists yet. Fix: raise to at least `sensitive` when `source.sensitivity` is `sensitive`, and add the case to T-DCF-04, or record why not.
- `contracts/saas-ports.md` "Factory" and "How `health` finds the state", ADR-F041-03: the design shares the stores between the backend and the background service but does not say they share one connector. With two, the jobs' open breaker is invisible to `/health` and does not stop `/changes` calling the product (FR-013, Story 3 scenario 6). Fix: give both the same connector instance in the started system, and have T-FLT-03 open the breaker from a job and read health through the backend.
- `contracts/saas-bff.openapi.yaml` `/changes`: no HTTP reply is given for a disabled connector (`not_allowed` / `connector_disabled`) or a product `404` or `409`. A direct mapping would tell an administrator their account has no access. Fix: answer `503 unavailable` and say so.
- `data-model.md` §7.2: the probe plan file's contents are not stated. A test route runs only after the token check (`services/bff/src/server.ts` lines 342 to 363), so the plan needs a token as well as the backend address and certificate. The text also does not say how the adapter returns "not tested" when nothing listens; a rejected adapter is not caught (`probe.ts` `withTimeout`). T-RFP-02 would expose this. Fix: list the plan fields and have the adapter catch the failure.

## Pass 1 findings

| Finding | Result |
|---|---|
| B1 class per field | Fixed: `fieldClasses` only raises; T-DCF-01 and T-DCF-04 |
| B2 send states and F-012 | Fixed: data-model §4.3 and §4.4 agree with `job-runner.ts` and `held-aside.ts`; CR-F041-04 adds what is missing |
| B3 re-check at delivery | Fixed: §4.2, T-HLD-02 |
| B4 `Idempotency-Key` | Fixed: contract, T-SEND-04 |
| B5 probe webhook door | Fixed in design (plan file, independent counts, "not run"); detail above |
| B6 every refusal is an event | Fixed: §5.2 fits F-008's event grammar; T-WH-07, T-WH-09, T-WH-11 |
| B7 `superseded` | Fixed: `processed` only; T-WH-06 |
| B8 event id | Fixed: `{1,64}`, which fits F-012's 128-character item ref |
| B9 problem shape | Fixed: URNs; 413 and 415 named in the contract and CR-F041-03 |
| Filter interface; check order; time limits; 401 and 403 tests; paging; test-only list; metrics; delivery request id; event builder values; seed marker; mock plants; row count and threat ids | Fixed |
| `health` | Fixed as asked; the shared-instance point above is new |
| `/speckit.checklist` | Done by hand (`checklists/plan.md`); the ticks are the author's |
| Due before G3 and not done | **Not fixed**: now B10 |

## E09 AI feature safety

No AI runs in the hub, the connector or the mock, and no product prompt, model or knowledge source is added.

| Checks | Result |
|---|---|
| 1 to 5, 8, 10 (prompts, filters, model access, answers, approvals, spend) | Not applicable |
| 6 processing in Australia | Met for the hub. Build-time writing is under WVR-002 and baseline manifest decision 4 |
| 7 nothing sent on its own | Met by design: every send comes from a named user's request; `saas-send` creates no item (T-SEND-03) |
| 9 outside text is data | Met by design: contract validation; outcomes hold no content (T-INJ-01). No AI reads SaaS text in this feature |

Verdict: ready for human decision, 0 critical. E09 asks a person to save it under `governance/packs/041-saas-product-connector/reviews/`.

## Assumed defaults and proposals for you

| Item | What approving accepts |
|---|---|
| Retry limit 2 (DEC-F041-11, OPEN-11) | A product outage across three job runs (the simulated schedule is one minute) holds sends aside until an administrator sends them back. This is narrower than SC-005's "delivered after recovery" |
| DEC-F041-17 | Support alerts for the two SaaS jobs also carry the item ref, changing F-012 FR-005 |
| DEC-F041-16 | Class order used to raise a field |
| DEC-F041-15 | A discarded read-back records no outcome |
| OPEN-07 | A probe run with no backend says "not run"; SC-011's "every run" wording is reworded later |
| DEC-F041-01 to -04, -06, -09, -14 | As `plan.md` "Decisions and waivers" |

Note for planning the build (not a finding): the last pack version change stopped implementation until a person wrote two directory seed review records (`governance/stops/2026-12-07-F-028-pack-version-review-records.md`). Expect the same at 2.11.0.

## Checked and found sound

- The hashes in the G3 pack §1 that I compared match the files as they are.
- With `data_classes: []` every send is refused before any read or call; `prohibited`, `restricted`, `opinion`, `security` and the linked stakeholder reference are never sent.
- Sandbox and live are disabled while the location is a placeholder. Every component has a stated location.
- Webhook signature over time and raw body, constant-time compare, 300-second window, one 401 body; the flood limit counts every refusal.
- Hub routes are administrator-only and return no record content; no secret in the browser; no direct call; no Graph scope; no new package.
- The mock is test-only, never loads the filter plants as product records and accepts only a made-up key.
- `docs/architecture/architecture.md` §15 reflects the revised flows, each with failure paths.
- Cost (zero run cost, with reasons), cost owner and rollback are stated. P5 contract lint is honestly marked not run.

**Verdict (E02 and E03):** the design is ready. G3 cannot pass until B10 is recorded.
