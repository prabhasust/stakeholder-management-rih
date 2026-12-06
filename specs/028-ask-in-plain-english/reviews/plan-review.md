# Independent review: plan gate

Pass: 1

Blocking findings: 0

Reviewed against E02 and E03 and the plan list in `prompts/author-self-check.md`: `plan.md`, `data-model.md`, `contracts/*`, ADR-F028-01 to 04, `architecture/change-requests.md`, `threat-model.md`, `connector-and-mock-changes.md`, `cost-model.md`, `docs/architecture/architecture.md` (§1, §3, §13), and the G3 pack. `check_gate.py --feature 028 --gate G2` passed (**Observed**); that record was relied on. I did not run the G3 check.

**First item, spec changes:** none. `spec.md` hashes to `bd225cda44ea…`, the G2-approved value, and `checklists/spec-changes.md` lists no change. G2 is therefore not stale. The advisory G2 condition 4 (scenario wording) is carried to the next edit.

**Not verified by me:** I could not parse the new YAML and JSON contract files (the parse command was refused in this session). Like the author, I read them by eye. P5 / GTE-ARCH-03 therefore still rests on T-CTRD-02 and a person's lint, as DEC-F028-08 says.

## Blocking
None.

## Worth fixing
- `data-model.md` §5 (state transitions, "any --Close or Esc--> closed; exchanges … kept") and DEC-F028-05: FR-008 says questions and replies are kept "only on screen in the open window". Keeping them in memory after the pane is closed goes beyond "only on screen", and the next person on a shared device sees them if sign-out is not used. The plan marks this an assumption for the product owner, so it is not blocking. Fix: take "closing clears" as the default, since it is the stricter reading and costs one line in `resetAskPane()`. If the default stays, the approver should confirm it knowingly.
- `plan.md` "Decisions and waivers", DEC-F028-07 (seven-year retention of AI query entries, owner security lead, gate G7): FR-015 and FR-022 require it, and no merged feature enforces it (**Observed** by the author). Naming the carrier at G7 leaves the declined entry unprotected for the whole build. Fix: name a carrier (F-008 or F-011) at G3 or replanning, and keep the entry out of any "satisfied" claim until then.
- `plan.md` Constitution Check P5 and G3 pack §4: contract parse and lint were not run, so P5 is correctly not marked passed. The approver should know the YAML and JSON are unparsed by any tool (mine included). Fix: have the coordinator run a parse before approval, so T-CTRD-02 is a confirmation and not the first test.
- `plan.md` "Decisions and waivers", E-reviews row, and G3 pack §4: E09 (AI flag), E12, E04, E07 and E14 are listed as required before G3 approval and are not run. This E02/E03 review does not replace them. Fix: the coordinator runs them before the person approves.
- `threat-model.md` B6 (Teams frame): the only row is S-28-02 (identity). Nothing says the web app refuses to be framed by anything other than the Teams host (frame-ancestors / content security policy), or that the pane in a frame leaks nothing to the host. ADVISORY, not a stated standard: add one row with a test, or state that F-010 already controls it.
- `data-model.md` §1: a decline is logged as access-log `refused` and event `denied`, the same as `write_refused`. A user who asks off-topic questions will add `denied` events to security monitoring. The plan says "Permission alert: no", which is right. ADVISORY: check with F-008 that `denied` plus `step=declined` does not feed a repeated-denial rule.
- `contracts/ask-pane-bff.openapi.yaml`: the stored value is 1 to 5 questions (`data-model.md` §3) but the response allows 0 to 5. This is correct, because an unreadable setting gives `[]`, but the contract description should say it, so a client developer does not read `[]` as a configured empty list.

## Assumed defaults for the approver
| Item | Default | Contradicts a source, weakens a control or adds scope? |
|---|---|---|
| DEC-F028-01 | Pack 2.8.0 → 2.9.0, re-read at the first generator task | No |
| DEC-F028-02 | Four test users unchanged | No |
| DEC-F028-03 | 14 new questions (5 off-topic, 6 opinion, 1 person-fact, 1 unverified, 1 rendering); 65 + 14 = 79 | No. It meets Q4's minimums, and the count adds up |
| DEC-F028-04 | No route changes the suggestions | No. It adds no scope |
| DEC-F028-05 | Closing the pane keeps the exchanges until reload | Arguably, against FR-008 "only on screen". See Worth fixing |
| DEC-F028-10 | 40 tasks or fewer | No |
| DEC-F028-11, 12 | Message wording; one decline message for both kinds | No. One message is the stricter choice for the existence leak |
| P-01 to P-03 | 90% within 30 s; one question at a time; no re-check on click | No |

## Checked and found sound
- **Requirement map (E02-1):** FR-001 to FR-028 and NFR-001 to NFR-004 map to a component and a test. Every `T-` id in the plan, threat model and NFR plan is defined in `test-strategy.md`, or is F-019's (T-LOG-*, T-FLT-11, T-INJ-01, T-MODE-03), which the plan says.
- **Constitution Check (E02-2, -11):** all 20 principles are mapped to gate controls or "no catalogue control", with evidence. Conditions are not shown as passes. The architecture document has §13 with sequences and failure paths. The G3 pack hashes match the files as left (plan, data model, threat model, test strategy, contract, research, cost model, change requests, architecture, G2 pack).
- **New technology (E02-3, -10):** no package, no service. ADR-F028-01 to 04 and eight additive change requests cover the schema and public-interface changes that AGENTS.md says need an ADR and a G3 CR. The ADR-F028-03 alternatives are real (hard-coded list; widening the admin settings route).
- **Simplicity (E02-5):** the Simplicity check lists each addition against a requirement and a simpler option. The per-question `declined` body is exactly `{outcome, requestId}`, so a decline cannot show whether a named person exists.
- **Integration (E02-7, -8):** every touchpoint names its SYS, CON, pattern and IA-01 row. There are no direct calls (NFR-INT-06 table empty), no new Graph scope, and no new mock. The mock gains AST-12 with the connector change. Custom code is limited to the web app, the BFF and connectors, and the hub keeps no copy of questions or answers.
- **Residency (E02-9):** every component has a location. SYS-009 and the transcript store are "not recorded", and sandbox stays refused until they are.
- **Contract (self-check):** the new route has the bearer scheme, 400/401/403/429 (with `Retry-After`)/503, a problem body, `additionalProperties: false` and `x-data-class` on every field. The route reads the setting as the user. The precedent exists: `ai-controls-routes.ts` serves `GET /api/v1/ai/switch` to any hub role from the same table. The numbers agree across plan, data model and contract (5, 2,000, `assistant.suggestedQuestions`, `declined`, `srih.declined`).
- **Counts:** 25 seed files observed (24 `sys-NNN.json` plus `sys-001-changes.json`), as the plan says.
- **Threat model (E03-1 to -10):** it covers B1, B2, B5 and B6, each STRIDE and LINDDUN row with a control and a test, the OWASP LLM rows, and the mock cases. There is no browser secret, nothing is stored in the browser, calls are made as the user, and no new service identity is added. The pane sends only `{question}` (T-PANE-02). The configuration is never read by code (T-CONF-05).
- **Cost and rollback:** build and run classes are stated, with the zero run cost explained (CON-11 cannot leave simulated mode without the spend cap). Rollback is a merge revert, with its limits stated.
- **Governance files:** the run changed no human-owned file. The edits to other features' artefacts are proposed as CRs, not made. The G2-pack line-86 correction (G2 condition 1) is in place and G2 still passes.
- **Nothing deferred silently:** DEC-F028-06 to -09 and OI-01 to OI-03 each have an owner and a gate, and none is marked satisfied.

Verdict: Ready for human decision.
