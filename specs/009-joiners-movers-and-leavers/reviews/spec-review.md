# Independent review: spec gate

Pass: 3

Blocking findings: 0

Reviewed: `specs/009-joiners-movers-and-leavers/spec.md` (SHA-256 `78b6708d75b2…`), `clarifications-pending.md` (`7fc90c58f28c…`), `checklists/requirements.md` (`c02cdf3e8d14…`), `review/spec-feedback-2.md` and `governance/packs/009-joiners-movers-and-leavers/G2-pack.md`. I checked them against E01 (`governance/prompts/reviews/E01-spec-review.prompt.md` v2.7.0), the earlier review (pass 2), the merged F-008 spec (`specs/008-audit-labels-security-monitoring/spec.md`), the merged F-012 spec, `governance/semantics/integration-catalogue.yaml`, the Integration Simulation Specification v1.5 and the F-008 code the spec cites. Observed in this session: `check_gate.py --baseline` and `--gate G1` (chain G0 to G1) pass. I did not run G2. The pack's hashes for the three spec files match the files. `git status` shows only the spec and pack folders as new, so the run changed no human-owned file.

## Earlier findings (pass 2)

| # | Finding | State |
|---|---|---|
| B1 | FR-025 relied on an "F-008 alert route" that does not exist | **Fixed**: option (i) applied. FR-025 sends one `flow.failed` event and F-008's existing "Flow failure" rule raises the alert. F-008 FR-013 defines that rule as "a `flow.failed` event", so one event gives one alert (Observed). `flow.failed` is one of the ten event types, and `flowId`, `step` and `refusal` are fixed detail keys (`security-event.ts:23, 38`, Observed). The Dependencies row, Key Entities, Story 4 scenarios 6 and 7, and SC-011 now match. The relation to F-012's support alert is stated, with classes `security` and `general` (F-012 D-CLS, D-Q6, Observed). See worth-fixing item 3 on how "once per outage" fits F-012 FR-005 |
| B2 | F-008 D-Q1 work not carried | **Fixed**: option (a) applied. FR-026 to FR-029, Story 6, SC-013, FR-019 item 10, FR-020, FR-021, the FR-007 exemption, NFR-001, the Edge Cases, `depends_on` [F-004, F-006, F-007, F-008], the `security` class for support-group membership, and coverage rows for IT-24, IT-36, IT-74, FS-ACC-10, NFR-SEC-A05, NFR-RF-03 and SIM 5.3 are all present. Each matches F-008 D-Q1, FR-001 (scopes and levels, union), FR-006, FR-013 ("Administrator reading a restricted record"; "a support administrator outside an elevation … produces no read event", P-11) and FR-030 ("removal fails") (Observed). Two accounts for `ust-support-administrator` are confirmed (`data/synthetic/config/directory.json:20`, Observed) |
| W1 | FR-011: group logged by name; event fields | Fixed: the group is logged by its directory identifier. Record, scope and sensitivity are plan item PI-01 |
| W2 | One-per-outage rule not in FR-025 | Fixed: FR-025 "Once per outage", which matches Story 4 scenario 6 |
| W3 | SC-010 vacuous for slow and duplicate modes | Fixed: SC-010 is limited to the four modes that stop confirmation, and slow and duplicate are tested by Story 5 scenario 9 and SC-012 |
| (pass 1 W10) | A-01 and the F-006 hold | Still open by design: this checkout has no `specs/006-*` (Observed, `ls specs/`). The spec's Status and A-01 hold G2 until F-006 merges and A-01 is checked against F-006's approved spec. This is for the approver, not a defect in the spec |

## Blocking

None.

## Worth fixing

1. **spec.md FR-027 and A-05 (Q7), Integration touchpoints row SYS-001/CON-01 ("except support-group membership")**: the spec says CON-01 does not read support-group membership, so that SYS-001 stays within its approved `general-personal` class (catalogue `SYS-001 data_classes: ["general-personal"]`, Observed). But no acceptance scenario or success criterion tests it. After FR-027, the identity mock holds the support group. A directory read of a user's memberships, the usual way to pick up changes, would return it unless the read filters it out. The control would then rest on an untested sentence. **Fix:** add a scenario to Story 6 or Story 5 and a clause to SC-013: "after an approved elevation adds the administrator to the support group in the identity mock, the CON-01 pick-up's output holds no support-group membership, and a reply carrying it is refused by CON-01's data class filter (F-004 FR-019)".

2. **spec.md FR-029 last paragraph and Scope coverage rows IT-24, IT-36, IT-74 ("Simulated only … real-service evidence in the client's Test environment")**: the Integration Simulation Specification v1.5, section 9 suites table, puts IT-36 in "Both, but only the sandbox result is evidence" (row "IT-18, IT-30 to IT-32, IT-34 to IT-36, IT-39"), and IT-74 likewise (row "IT-74 to IT-77"). IT-24 is in no row, so it defaults to both suites. Yet SIM 3.2 and the catalogue give SYS-012 and SYS-011 no sandbox (`sandbox: "none"`; F-008 FR-024 "None [Q6]"). The spec settles this tension in its own words ("evidence … from the client's Test environment") without citing the two sources or naming who accepts the gap. It does not change what gets built. **Fix:** state it as a source fact with both IDs (SIM section 9 table; SIM 3.2 / catalogue `sandbox: "none"`). Say that the sandbox-suite evidence for IT-24, IT-36 and IT-74 cannot be produced in this build. Name the owner who records the gap for pilot readiness (F-036), as FR-018 does for IT-02 to IT-04.

3. **spec.md FR-025 "With F-012", Story 4 scenario 7, SC-011 last sentence and PI-02**: the decision is "at most one F-012 support alert per outage". But F-012 FR-005 (merged) raises one support alert for each item still failing after the retry limit, in each run. A scheduled pick-up that fails across several runs of one outage would raise one alert per run unless F-012's behaviour is changed or bypassed. A failed directory read also has no item with scope and sensitivity to hold aside, as FR-005 expects. PI-02 leaves "how" to the plan, which is the right place, but does not say what happens if the only way to meet it changes F-012. **Fix:** add to PI-02: "if limiting F-012 to one support alert per outage needs a change to F-012 FR-005, the plan raises a change request rather than changing F-012; the simple alternative is not to run the pick-up as an F-012 job".

4. **spec.md Integration touchpoints, row "SYS-012 privileged access mock to SYS-001 identity mock", Connector column "None (mock to mock …)"**: F-008's touchpoint table (`specs/008-…/spec.md` line 483) lists the same exchange under "CON-01 (identity mock)". The data class and direction agree; only the connector column differs, and under Q7 F-009's wording is the more accurate one. **Fix (optional):** add a note that F-008 lists it under CON-01 (identity mock), and that under Q7 it is a mock-to-mock exchange that CON-01 does not carry.

## Checked and found sound

- E01 check 1 (source fidelity) for text new in this pass: IT-24 ("Access appears on approval and ends on time; both logged"), IT-36 ("Refused without elevation; alert raised with elevation") and IT-74 ("Hub access still ends on time") match SIM v1.5 section 9.1 (lines 764, 777, 809). F-008 D-Q1, FR-001, FR-006, FR-007, FR-010, FR-013 and FR-030 are quoted correctly. The `adminRole=support_admin` value and the "no read event outside an elevation" rule match F-008 FR-010, FR-013 and P-11.
- E01 check 2: Story 6 scenarios 1 to 7 are testable in simulated time and cover the edge cases: no elevation, overlap (union), the approved end and early end, removal fails, membership without elevation, and a check that cannot answer (Edge Cases). The FR-007 and FR-028 exemption fails closed, consistent with constitution 1.2.0 P7.
- E01 checks 3, 5, 6 and 9: no technology choice is added; out-of-scope parts are named with their carrying feature; new terms (elevation, support group, approved end, active-elevation check, outage) are defined or attributed to F-008; there is no CRM, media or portal scope, and nothing is sent outside the organisation.
- E01 checks 4, 7 and 8: A-05, PI-01 to PI-03 and Q7 are labelled and owned. Actors include the UST support administrator and the client approver. Every new entity has a data class, and support-group membership is `security`, matching F-008. Governance flags are answered, and the regulatory flag decides no applicability.
- Feedback 2 is applied in substance, item by item (Blocking 1 option (i), Blocking 2 option (a), the `depends_on` list, no commits).
- Counts: the pack reports 11 `(assumed - pending review)` marks and 0 `[NEEDS CLARIFICATION]`, which matches the spec (Observed, grep). `clarifications-pending.md` ends `assumed=2 open=0`, which is consistent with Q6 and Q7.
- No new Graph permission. FR-012 still limits the feature to the approved read-only `Directory.Read.All`, and F-009 makes no CON-14 call of its own.

### Assumed defaults for the approver

| Q | Default applied | Reviewer view |
|---|---|---|
| Q6 | `flow.failed` event after 30 minutes without a successful pick-up; a setting whose value must be less than one hour | Sound. Contradicts no source. Feedback 2 restates 30 minutes but did not mark Q6 confirmed, so the mark correctly stays |
| Q7 | CON-01 does not read support-group membership; the change passes only from the privileged access mock to the identity mock | Sound and the most restrictive option. Keeps SYS-001 within its catalogue class, and no IT scenario depends on CON-01 reading the group. It needs a test (worth fixing 1) |
