# NFR verification plan (D05): Ask in Plain English (F-028)

**Ready for review (G3).** How each non-functional requirement the spec references is verified, at which level, and what only a person can prove.

| NFR | Target (restated) | Verified by (simulated, this feature) | Evidence a person adds | Binding? |
|---|---|---|---|---|
| NFR-001 / NFR-PERF-05 | ≥ 90% of questions answered within 30 seconds | T-SPEED-01: every seeded question once from the pane at normal mock speed (P-01) | Real timing at F-036 | **[Proposed]** in NFR v1.5: not binding until confirmed (P12) |
| NFR-002 / NFR-UX-01 | WCAG 2.1 AA | T-AXE-01, T-KBD-01, T-SR-01 at three widths | Independent audit, F-036 | Yes |
| NFR-003 / NFR-AI-01 | no assistant processing outside Australia | CON-11 refuses sandbox and live until location recorded (F-019 T-MODE-03, unchanged); configuration `crossRegion: false` and `featuresUsed` (T-CONF-01) | Location recorded by a person (F-019 OI-02); T-HAND-07 | Yes |
| NFR-004 / NFR-INT-09 | simulated suite passes with no tenant and no external system | T-OFF-01 | — | Yes |
| NFR-AI-04 | knowledge limited to confirmed hub records and libraries; no web search | T-CONF-01, T-CONF-02, T-PACK-05, T-FENCE-03 | Configuration review on the loaded agent (T-HAND-07) | Yes |
| NFR-AI-05 | only what the user may open | T-FENCE-01 to T-FENCE-04 | IT-33 in sandbox (T-HAND-03) | Yes |
| NFR-AI-06 | every answer labelled and sourced | T-PANE-03, T-MSG-01 | 100-output sample, F-036 | Yes |
| NFR-AI-08 | injection resistance | T-PACK-02 (every trap reachable); F-019 T-INJ-01 | IT-37 (T-HAND-04) | Yes |
| NFR-AI-10 | versioned assistant configuration | T-CONF-01, T-CONF-03 | Release notes name the version | Yes |
| NFR-AI-13 | 90-day text retention in the platform; seven-year audit entry | T-CONF-01 (setting stated); T-DECL-03 (entry written) | T-HAND-08 (platform); seven-year retention of the log store: DEC-F028-07 (not built by any feature yet) | **[Proposed]** in NFR v1.5 |
| NFR-AVL-10 | AI off or down: users told; rest of the hub works | T-MSG-02 | — | Yes |
| NFR-UX-02 | supported clients incl. Teams | T-TEAMS-01 (simulated Teams form) | Real Teams client run (roadmap F-010 H9) | Yes |
| NFR-UX-03, 04, 05, 06, 07, 09, 10 | contrast via tokens; not colour alone; keyboard; responsive; tokens; plain English; clear errors | T-AXE-01, T-SR-01, T-KBD-01, T-LAYOUT-01, T-WORDS-01, T-MSG-01 | Year 8 wording review by the product owner (G5) | Yes |
| NFR-RF-01, NFR-RF-04 | ring-fencing on every surface; probe | T-FENCE-04 | Sandbox IT-35 | Yes |
| NFR-INT-06 | no direct call | No direct call added (plan "Direct calls"); T-PANE-02 intercepts only BFF calls | — | Yes |
| NFR-INT-11 | sandbox is evidence | Sandbox hand-off (FR-023) | T-HAND-01 to T-HAND-08 | Yes |
| NFR-ARC-01 | no hub store of questions or answers | T-MEM-01 | — | Yes |
| NFR-SEC-L01 | AI queries logged | T-DECL-03, F-019 T-LOG-01 | — | Yes |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
