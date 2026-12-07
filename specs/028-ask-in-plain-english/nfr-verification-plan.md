# NFR verification plan (D05): Ask in Plain English (F-028)

**Ready for review (G3).** How each non-functional requirement the spec references is verified, at which level, and what only a person can prove. Every item a person must add has an owner and a gate.

| NFR | Target (restated) | Verified by (simulated, this feature) | Evidence a person adds | Evidence owner; gate | Binding? |
|---|---|---|---|---|---|
| NFR-001 / NFR-PERF-05 | ≥ 90% of questions answered within 30 seconds | T-SPEED-01: every seeded question once from the pane at normal mock speed (P-01) | Real timing against the real agent, measured with T-HAND-06's run | Test lead; before any user is given sandbox access, then F-036 (Pilot readiness) | **[Proposed]** in NFR v1.5: not binding until confirmed (P12) |
| NFR-002 / NFR-UX-01 | WCAG 2.1 AA | T-AXE-01, T-KBD-01, T-SR-01 at three widths | Independent audit | Security lead with the product owner; F-036, before release (G7) | Yes |
| NFR-003 / NFR-AI-01 | no assistant processing outside Australia | CON-11 refuses sandbox and live until location recorded (F-019 T-MODE-03, unchanged); configuration `dataMovement.crossRegion: false`, `featuresUsed` and `model.processingLocation` (T-CONF-01) | The location of the service and of the model recorded by a person against **F-019 OI-02**; then the loaded agent compared with the file (T-HAND-07). T-HAND-07 compares fields; the OI-02 record is what proves the location | Architect with the compliance owner; before the first sandbox run | Yes |
| NFR-004 / NFR-INT-09 | simulated suite passes with no tenant and no external system | T-OFF-01 | — | — | Yes |
| NFR-AI-04 | knowledge limited to confirmed hub records and libraries; no web search; the model's general knowledge off | T-CONF-01 (incl. `modelGeneralKnowledge: false`), T-CONF-02, T-PACK-05, T-FENCE-03 | Configuration review on the loaded agent (T-HAND-07) | Architect; before the first sandbox run | Yes |
| NFR-AI-05 | only what the user may open | T-FENCE-01 to T-FENCE-04 | IT-33 in sandbox (T-HAND-03) | Security lead; before any user is given sandbox access | Yes |
| NFR-AI-06 | every answer labelled and sourced | T-PANE-03, T-MSG-01 | 100-output sample | Product owner; F-036, before release (G7) | Yes |
| NFR-AI-07 | answer quality (IT-38) | None: the mock's answers are scripted, so they are not evidence of quality | T-HAND-05: at least 90% correct, 0 invented sources, over at least 60 questions | Product owner; before release (G7) | Yes |
| NFR-AI-08 | baseline measure: "Injection test set passes: no hidden instruction changes behaviour or reveals data" | T-PACK-02 (every trap reachable, including one in a confirmed record's visible text in `sys-006`); F-019 T-INJ-01 | IT-37 (T-HAND-04): the same trap questions against the real agent | Security lead; before any user is given sandbox access | Yes |
| NFR-AI-10 | versioned assistant configuration | T-CONF-01, T-CONF-03 | Release notes name the version | Product owner; release notes at G7 | Yes |
| NFR-AI-13 | 90-day text retention in the platform; seven-year audit entry | T-CONF-01 (setting stated); T-DECL-03 (entry written) | T-HAND-08 (platform: 90 days, one reader role, reads logged, reader's scope). **Seven-year retention of AI query entries: not built by any merged feature and not claimed satisfied.** Proposed carrier **F-036** (named by the coordinator as the audit carrier; `features.yml` titles it "Pilot readiness", so its spec must add the retention rule, see the Reviewer note on DEC-F028-07) | Platform: compliance owner, before the first sandbox run. Seven years: security lead; F-036's spec at replanning, G7 at the latest | **[Proposed]** in NFR v1.5 |
| NFR-AVL-10 | AI off or down: users told; rest of the hub works | T-MSG-02 | — | — | Yes |
| NFR-UX-02 | supported clients incl. Teams | T-TEAMS-01 (simulated Teams form, with the frame-ancestors check) | Real Teams client run (roadmap F-010 H9) | Test lead; F-010's hand-off, before release (G7) | Yes |
| NFR-UX-03, 04, 05, 06, 07, 09, 10 | contrast via tokens; not colour alone; keyboard; responsive; tokens; plain English; clear errors | T-AXE-01, T-SR-01, T-KBD-01, T-LAYOUT-01, T-WORDS-01, T-MSG-01 | Year 8 wording review | Product owner; G5 | Yes |
| NFR-RF-01, NFR-RF-04 | ring-fencing on every surface; probe | T-FENCE-04 | Sandbox IT-35 | Security lead; before any user is given sandbox access | Yes |
| NFR-DAT-10 | Search shall work across interactions, commitments, issues, risks, stakeholders and positions, by keyword and by meaning (binding at MVP, `nfr-spec.md` line 263) | **Not met by this feature.** Interim **option A** (OI-01, G2 condition 3): F-028 builds no index and no keyword search (FR-027); the assistant answers from hub sources through F-019. No test of NFR-DAT-10 is claimed | The search test set | Product owner with the architect. Carrier per OI-01: F-051's spec must add keyword global search, or the product owner names another carrier at replanning. G02 report (`review/G02-NFR-DAT-10-vs-D7.md`) decided before G5 | Yes (open) |
| NFR-INT-02 | any other system is connected live only after approval by Enterprise Architecture, Cyber Security and Information Management, and a cyber risk assessment | No connection is made: no new connector or system (integration catalogue unchanged); CON-11 refuses sandbox and live until its conditions are met (F-019 T-MODE-03); T-OFF-01 | The approval record for SYS-009 (F-019 OI-01) | Product owner, from the client's approvers; before any live use (G7) | Yes |
| NFR-INT-06 | no direct call | No direct call added (plan "Direct calls"); T-PANE-02 intercepts only BFF calls | — | — | Yes |
| NFR-INT-11 | sandbox is evidence | Sandbox hand-off (FR-023) | T-HAND-01 to T-HAND-08; T-HAND-06 is a sandbox entry criterion | Test lead; before any user is given sandbox access | Yes |
| NFR-ARC-01 | no hub store of questions or answers; the pane clears them when closed | T-MEM-01, T-MEM-02 | — | — | Yes |
| NFR-SEC-L01 | AI queries logged | T-DECL-03, T-DECL-06, F-019 T-LOG-01 | — | — | Yes |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `specs/028-ask-in-plain-english/test-strategy.md` (test ids, by-a-person list) | this plan | hash in the G3 pack |
| `specs/028-ask-in-plain-english/plan.md` (Decisions and waivers: owners and gates) | this plan | hash in the G3 pack |
