# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed against E02, E03 and the plan list in `prompts/author-self-check.md`, after plan feedback 1. `check_gate.py --gate G2` for this feature passed (**Observed**); that record was relied on. I did not run the G3 check.

**First item, spec changes:** none. `spec.md` hashes to `bd225cda44ea…`, the G2-approved value, and `checklists/spec-changes.md` is unchanged. G2 is not stale. The plan now reads FR-008 "only on screen in the open window" as "closing the pane clears"; this is a reading, not a text change (`review/impact.md`).

**Hash check (Observed):** I hashed the 16 files I could name from the G3 pack (spec, plan, research, data model, threat model, test strategy, cost model, NFR plan, privacy, ring-fencing, the three contracts, ADR-02, change requests, architecture). Every hash matches the pack. I did not re-hash the remaining rows.

## Earlier findings (pass 1)
| Finding | Status |
|---|---|
| Closing the pane should clear exchanges (DEC-F028-05) | **Fixed.** Consistent in `data-model.md` §5, `ask-pane-ui.md:54`, ADR-F028-04, `research.md:31`, `architecture.md` §13, and T-MEM-01/02. |
| Seven-year retention carrier (DEC-F028-07) | **Fixed with a caveat.** F-036 is named as the proposed carrier and the entry is not claimed satisfied in `plan.md`, `data-model.md`, `privacy-assessment.md`, `cost-model.md` or the NFR plan. See Worth fixing 1. |
| Contract parse not run | **Not fixed, still a person's step.** Unchanged and correctly not marked as passed. See Worth fixing 2. |
| E09, E12, E04, E07, E14 not run | **Fixed.** Run by the coordinator; their findings are applied (below). |
| B6 frame control | **Fixed.** `threat-model.md` S-28-03 cites F-010's `frame-ancestors` control (observed in `vite.config.ts:32`), and T-TEAMS-01 now has a frame check. |
| `denied` + `step=declined` and alerting | **Fixed.** Checked against F-008's `repeated_denials` (counts `access.denied` only); T-DECL-07 proves it with a control case. |
| `[]` meaning in the suggestions response | **Fixed.** `ask-pane-bff.openapi.yaml:39,87` say "setting unreadable". |

## What the fixes changed (checked)
- `modelGeneralKnowledge: const false` and `model {provider: const "Microsoft", name, processingLocation}` are in the schema (`assistant-configuration.schema.json:14-23,127`), with an `if` on `processingLocation: Australia`. T-HAND-07 and T-CONF-01 test them.
- T-DECL-06 (`duplicate`) and T-DECL-07 exist and are listed under SC-005. CR-F028-03 carries `mocks/assistant/server.ts` and states the order token → fault → planted → AST-12.
- T-HAND-06 is a named sandbox entry criterion; T-HAND-05 states 90%, 0 invented sources, at least 60 questions.
- DEC-F028-01 is worded as the coordinator directed (F-050 takes 2.9.0; F-028 takes the next free minor at rebase). T-PACK-04 does not hard-code a version.
- The cost model has the pilot, year 1 and year 3 columns, FO-06 tags and a core/client split. No price is invented.
- Nothing the fixes changed contradicts another file that I found.

## Blocking
None.

## Worth fixing
1. `plan.md` DEC-F028-07 and `nfr-verification-plan.md` NFR-AI-13 row: the plan names F-036 as the audit carrier, but `features.yml` titles F-036 "Pilot readiness", and the plan says so itself. The decision is the coordinator's and is marked Open, so it is not blocking. Fix: confirm the carrier when F-036's spec is written, or name a different one at replanning. Keep the entry out of any "satisfied" claim until then (it is).
2. Contract files are still unparsed by any tool. Fix: run a YAML and JSON parse (and the Spectral lint) before approval, so T-CONF-01 and T-CTRD-02 confirm and do not discover.
3. `plan.md` DEC-F028-13 (reader's scope and clearance for platform transcripts) and DEC-F028-09 (vendor facts) are `[Confirm]` items for the compliance owner and product owner. They block sandbox use through T-HAND-06 to T-HAND-08, not the build.

## Assumed defaults for the approver
| Item | Default | Contradicts a source, weakens a control or adds scope? |
|---|---|---|
| DEC-F028-01 | Next free pack minor at rebase (2.10.0 if F-050 has merged) | No |
| DEC-F028-02 | Four test users unchanged | No |
| DEC-F028-03 | 14 new questions; 65 + 14 = 79 | No |
| DEC-F028-04 | No route changes the suggestions | No |
| DEC-F028-05 | Closing clears the exchanges (decided by the coordinator) | No; the stricter reading |
| DEC-F028-10 | 40 tasks or fewer | No |
| DEC-F028-11, 12 | Message wording; one decline message for both kinds | No |
| DEC-F028-13 | Reader also needs the scope and clearance of the record (interim) | No; the stricter choice |
| P-01 to P-03 | 90% within 30 s; one question at a time; no re-check on click | No |

## Checked and found sound
- Requirement map, Constitution Check (20 principles with gate controls), architecture §13 with failure paths, and the Simplicity check are unchanged in substance and still sound.
- No new package, service, scope, direct call or mock; ADR-F028-01 to 04 and the change requests cover the schema and public-interface changes.
- The decline body stays `{outcome, requestId}`, so a decline cannot show whether a named person exists.
- Residency: every component has a location; sandbox stays refused until SYS-009 and the transcript store are recorded.
- The threat model covers B1, B2, B5, B6, STRIDE, LINDDUN and OWASP LLM rows, with a control and a test for each. The residual risk R-28-01 (an opinion arriving as a sourced answer) is stated.
- Cost and rollback are stated, with a zero build-stage run cost explained.
- The run changed no human-owned file.

Verdict: Ready for human decision.
