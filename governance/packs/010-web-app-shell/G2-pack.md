Ready for review

# G2 pack — F-010 Web app shell — prepared by agent for human review

Addressed to the product owner (Q1 also to the security lead; one person under waiver WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/010-web-app-shell/spec.md` | `f8d8e959c8ae2dd720fbf0d591d7ffc3048a649b03b41b2b3b4b7a070195ac1f` |
| `specs/010-web-app-shell/checklists/requirements.md` | `1cdb48047be6a39693a23922f60dfd8fc0241639fc70bdbfbd6c7e6d49d65be2` |
| `specs/010-web-app-shell/clarifications-pending.md` | `15188b3418b6c2a57467649b45c4c7795126267864a7b7e5c70bab9c5b0bb855` |
| `.specify/feature.json` | `e7d096d3005dd828ebe0110dce8b395d4d74950de87ab97ecf141d766e3efee8` |

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- F-010 specifies the frame every screen sits in (FS §9.3): header, left navigation grouped by task, page area with title, and footer (9 user stories, 31 FRs, 8 success criteria).
- The user sees their own name and their FS §2.2 role name (nine security roles, exact names; D1). Role names come from F-006's group-to-role mapping (D2). The navigation shows only the items their roles allow (FS-ACC-01), from a role table (Q1, assumed). The backend stays the access control (F-006). Board report reader has no hub role and sees the "no hub role" page.
- "SIMULATED DATA" shows in the Header status strip on every page and state unless the mode is live, including sandbox and when the mode is missing or unreadable (a change from today's simulated-only switch, D3); live is proved by a test that gives the live value to the web app alone. Nothing is set to live.
- Added by feedback 1: runs in a Teams tab (FR-028, package and SSO stay with F-018), Ctrl+K command palette (FR-029), refused-page message naming the role needed (FR-030), status strip with room for connector status (FR-031), FS §9.2 token names.
- WCAG 2.1 AA from the first screen, with contrast 4.5:1 and 3:1, keyboard, 200% zoom and 320 px reflow, the FS §9.7 widths (1200 / 768), and one plain-words pattern for errors and empty states.
- Test data comes from the pack: the answer key gets a shell entry per seeded hub user (name, roles, exact navigation, or the refusal), made by the generator; the seed must hold every role alone plus a multi-role user, and the generator is extended where it does not.

## 3. Trace coverage

**Observed**: a grep of `spec.md` for FS-, NFR-, SIM-, SYN-, IT-, BI-, SYS-, CON-, REG- and FE- ids listed 49 distinct ids before feedback 1; feedback 1 adds FS-CAP-08, FS §3 (D10) and BI-21 (not re-counted). Each baseline id has a row in the coverage table; FE ids are listed as standards, REG ids in the governance flags.

| Status | IDs |
|---|---|
| Covered | FS §3 (D10), FS §9.2, §9.5 (empty state, error), §9.7, §2.1/§2.2; NFR-UX-03, 04, 05, 06, 09, 10; NFR-PRV-06; NFR-PERF-02; NFR-ARC-10; NFR-INT-02, 05, 11; NFR-SEC-D07; SIM §3.1 rows; IT-85; SYS-001; SYN-KEY-04, 06, SYN-PRN-04, 07, SYN-SEED-01, SYN §5.3, SYN-SAF-01, 06; BI-02; design reference §2, §3 |
| Covered in part | FS-CAP-08 (package and SSO: F-018), BI-21 (connector status later), FS §9.1 (brand values OI-03), §9.3 (search, Ask, inbox count, notifications in later features), §9.6, §9.8; FS-ACC-01 (service refusal F-006), FS-ACC-04 (record rule F-006); NFR-UX-01 (independent audit OI-01), NFR-UX-02 (Teams OI-02), NFR-UX-07; NFR-AVL-12; NFR-PERF-11; NFR-SEC-D08; SIM-PRN-08 (screens only); SYN-SAF-02 (decision 5); BI-04; design reference §1.1 |
| Applied | Manifest decisions 4, 5, 6 |
| Out of scope | FS §9.4 S1–S21 (business screens); FS §9.5 record components (F-013); FS-ROL-01 to 04 (F-015); FS-ACC-10 (F-008); SIM-DAT-09 (F-003); CON-01 (F-004) |

**Open trace inputs**: none.

## 4. Review results

- **Observed**: the requirements checklist has all 16 items ticked; findings and fixes are in its Notes (iteration 3 records spec feedback 1).
- **Observed**: spec feedback 1 (D1 to D5, P1 to P3, and the "also" items) is applied; the file-by-file effect on later stages is in `review/impact.md`. The prior independent review's blocking finding (ten roles) is fixed; it has not been re-run.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers (grep).
- **Observed**: `check_gate.py --gate G0 --gate G1` and `--baseline` passed in this session.
- **Not run**: an independent E-review and the traceability script.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| D1 to D5, P1 to P3 | Product owner | Decided at feedback 1; applied |
| Q1 role-to-navigation table (FR-006), now nine roles; Compliance Reviewer sees Home only because FS §9.3 has no audit item (a gap, not a derivation) | Product owner, security lead | Assumed default — confirm or change |
| OI-05 routing library, and `/api/me` role names, each need an ADR and G3 change request at plan if taken | Tech lead | Plan |
| Q2 "role lens" means the user's own hub roles; stakeholder-role filtering stays F-015 | Product owner | Assumed default |
| Q3 neutral placeholder tokens until the client's brand values exist | Product owner | Assumed default |
| Q4 not-built items: navigation shows a "not ready yet" page; header and bottom-bar controls hidden | Product owner | Assumed default |
| Q5 privacy notice "first use" = first sign-in per browser, no personal data kept | Product owner | Assumed default |
| A-01 F-004 reused; A-02 one environment-level mode setting; A-03 audit and Teams outside brief; A-04 sandbox by a person | Tech lead / product owner | G3 / G2 |
| P-01 also show Help in the Header | Product owner | Not accepted at feedback 1 |
| OI-01 feature for the independent WCAG audit (recommended F-036); OI-02 Teams package and SSO (now pointed at F-018); OI-04 feature for S1 Home content | Product owner | Next replanning |
| OI-03 brand values, privacy notice text, Acknowledgement, help and support values | Design lead; client privacy owner | G7 |

Defaults table (question, default applied, why, what changes otherwise) is in `clarifications-pending.md`.

## 6. Changes since last approval

Revised after spec feedback 1: nine roles with exact names (FR-004, FR-006, FR-025, FR-026, Stories 2 and 8, SC-002, edge cases, actors, Q1); F-006 role names and `SignedInHome` replaced (FR-004, A-01); fail-safe marker (FR-010, Story 3); Teams tab (FR-028, Story 9); nothing for the Compliance Reviewer beyond Home (FR-006, D5); routing-library flag (OI-05); FS §9.2 token names (FR-017); SC-006 says six scenarios; "Header" used throughout; no-hub-role answer-key entry (FR-025); P1 to P3 added (FR-029 to FR-031). Coverage table gains FS-CAP-08, FS §3 and BI-21.

## 7. Agent self-check

- Spec states what and why; no language, framework or library named. Every FR carries `(src: …)`.
- The author self-check list for specify was applied; numbers from the baseline are restated in the requirements.
- No human-owned file edited. `AGENTS.md`/`CLAUDE.md` not touched; no agent context file update was needed.
- Stop events: none. **INJECTION-SUSPECT**: none. Note: the baseline names a real client brand site (FS §9.1); the spec does not repeat it and FR-018 forbids taking values from it until the design lead records them.

## 8. Recommendation (the agent's, not a decision)

Approve G2 after deciding Q1 to Q5, with Q1 the one most worth a careful look. Running `/speckit.clarify` is optional: no markers remain.

Waiting for human decision on G2.
