Ready for review

# G2 pack — F-019 Assistant connector and AI controls — prepared by agent for human review

Addressed to the product owner (Q2 and Q3 also to the security lead, Q6 to the compliance owner; one person under waiver WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | `4f5686477fbbd2a97d2e33e259e14509c4d7bf243459703be94f51e191c51450` |
| `specs/019-assistant-connector-and-ai/checklists/requirements.md` | `6073bd219663a4fd8e9e8b243ba6a8a4ab273961a219cf50f4bd2ac416fb4191` |
| `specs/019-assistant-connector-and-ai/clarifications-pending.md` | `8fdd57d98b20c882ccae8c81bbfbc5e21545fbeb30c75c952b0dd04e44c908de` |
| `.specify/feature.json` | `091c755fbefd259010201a2614ec4f6aedf81be35782df13cda0d8af7633d13d` |

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- F-019 specifies the hub's one path to its assistant (CON-11, SYS-009): a question is sent as the signed-in user, and the answer comes back marked AI-generated with at least one source, or "no sources found" (7 user stories, 34 FRs, 4 NFRs, 12 success criteria).
- FS-ACC-06 is enforced twice: the assistant mock applies a copy of the access rules from its seed, and the hub checks every returned source with F-006's access decision and withholds the whole answer if one fails (Q2). A 50-question × 4-user permission pack runs in the simulated suite as early warning; the sandbox run by a person is the evidence.
- The shared AI controls of FS §6.15: an AI on/off switch, AI field mode Off or Suggest with Auto refused (manifest decision 1), one log entry per question with no text, nothing sent outside, and a monthly spend cap with 70% / 90% alerts and a pause (NFR-AI-09, IT-76).
- The assistant mock calls no AI model; its seed is built by script from the answer key and a new question set of at least 60 questions replacing the pack's 60 placeholders, each source carrying scope, sensitivity, responsible person and who may see it (SYN-SEED-01 to 06). Every seed is re-derived under the new pack version.
- The answer key records, for each seed item, its backends and each connector test's expected result per user type (SYN-KEY-06). Nothing is set live; outside simulated mode the connector stays blocked until the permission (OI-01) and processing location (OI-02) are recorded.

## 3. Trace coverage

**Inferred** (read while writing, not by script): every baseline id the brief names and every id the spec cites has a row in the coverage table.

| Status | IDs |
|---|---|
| Covered | CON-11, SYS-009; FS-ACC-06 (simulated); FS-AIG-01, 02 (as decided), 05 (assistant path); FS-ASK-02, 03, 04, 06; BRU-02, 06, 12; D7, D12, D16, D17, D19, D20; SYN-SEED-01 to 06; SYN-KEY-04, 05, 06; SYN §8.4, §9.6 (CON-11), SYN-PRN-09, SYN-TIM-01, SYN-GEN-04; SIM §5.16, §13; SIM-MCK-01 to 18; SIM-M365-01 to 05; SIM-CON-01 to 10; SIM-DAT-06, 07, 10; IT-40, 41, 42, 47, 48, 49, 76, 101, 102, 112, 123; NFR-AI-01 (blocking rule), 04, 05 (simulated), 06, 09; NFR-AVL-10, NFR-PERF-05 (simulated), NFR-SEC-A11, L01, L03; NFR-INT-02, 03, 05, 08 to 11, 13; BI-13, 16 to 19 |
| Covered in part | FS-AIG-03, 04, 06; FS-ASK-01; FS-ACC-03, 04, 05, 08, 09; FS-POS-06; IT-03, 15, 33, 34, 35, 37, 115, 127; NFR-AI-07, 08, 13; NFR-RF-01, 04 |
| Applied | Manifest decisions 1, 2, 4 |
| Out of scope (carried by) | FS-ASK-05 (F-028, F-029), FS-ASK-07 (F-028), FS-AIC-05 (F-020), IT-11 (F-020), IT-16 (F-028, F-029), IT-17 (F-030), IT-38 (F-036), SIM-M365-06 (F-036), NFR-AI-02, 03 (F-036), NFR-AI-10 (F-028), NFR-AI-11, 12 (flagged for a person) |

**Open trace inputs**: none.

## 4. Review results

- **Observed**: the requirements checklist has all 16 items ticked after one iteration; it found three issues (IT-76 missing from coverage, placeholder source hashes, Q3 users not shown to exist), all fixed (see its Notes).
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 0 placeholder hashes (grep).
- **Observed**: `check_gate.py --gate G0 --gate G1` and `--baseline` passed in this session; the five baseline hashes match the manifest.
- **Observed**: the pack's CON-11 access plant (`ACCESS-019`), 40 canaries, 15 injection traps, 5 write attempts (target CON-18, IT-119) and the 2 SYS-009 fault fixtures exist in `plants.json`, pack 2.5.0.
- **Not run**: an independent E-review and the traceability script.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Q1 F-019 builds the shared AI controls (switch, field mode Off/Suggest, label and sources, log, nothing outside); no admin screen | Product owner | Assumed default |
| Q2 a returned source that fails the hub's check withholds the whole answer and raises an alert | Product owner, security lead | Assumed default — the one most worth a careful look |
| Q3 four user types: Network engager with column profile, two-scope restricted executive without it, Retail engager, hub administrator | Security lead | Assumed default |
| Q4 spend cap built here (monthly count, 70% / 90% alerts, pause) | Product owner, cost owner | Assumed default |
| Q5 question set ≥60 replacing the placeholders, 50 permission questions with coverage minimums | Product owner | Assumed default |
| Q6 the hub keeps no question or answer text; one log entry per question without text | Compliance owner | Assumed default |
| A-01 to A-07 (reused merged parts, placeholder scopes, sandbox by a person, pack version rule, question text class, AI-enabled fields, cap time zone) | Tech lead / product owner / compliance owner | G2 or G3 as listed in spec |
| P-01 to P-03 (no text in mock status view, delay-based timing test, in-flight behaviour) | Tech lead / product owner | G2 / G3 |
| OI-01 no permission-register entry for reaching the assistant as the user; FS-ASK-05 **[Confirm]** | Security lead, architect | Before G3 (record) |
| OI-02 SYS-009 `residency` placeholder | Architect, security lead | Before sandbox use |
| OI-03 SYS-009 `data_classes` omits `opinion` though answers may carry it to column-profile holders | Compliance owner | G2 |
| OI-04 NFR open item N2, sandbox proof of trimming | UST architecture | Before pilot |
| OI-05 real cap value, LIC-004 quantity | Product owner, cost owner | Before sandbox use |
| OI-06 `features.yml` gives F-019 `depends_on: []` though it builds on F-002 to F-008, F-013 (all merged) | Product owner | Replanning |
| OI-07 SYN-GEN-04 **[Confirm tool]** | SYN owner | Before G7 |
| OI-08 FS O8, unverified records in AI answers | Product owner, with client | Before client release |

Defaults table (question, default applied, why, what changes otherwise) is in `clarifications-pending.md`.

## 6. Changes since last approval

First version; no earlier approval.

## 7. Agent self-check

- Spec states what and why; no language, framework or library is chosen. Every FR carries `(src: …)`.
- The author self-check list for specify was applied; numbers from sources (30 seconds, 50 × 4, ≥60, 70% / 90%, 10-second slow mode, HTTP 429, five minutes) are restated in the requirements that depend on them.
- Governance flags: AI surface Yes (D14), opinion content Yes (D12), catalogue backends Yes (SYS-009 new; SYS-006, SYS-004, SYS-011 existing), AI behaviour Yes (NFR-AI-11, NFR-AI-12 / MS-29, E09 before G3, threat model at G3), licence Yes (LIC-004, D13), regulatory candidates REG-001 to REG-004 for the compliance owner.
- No human-owned file edited. `AGENTS.md` / `CLAUDE.md` not touched; no agent context file update was needed.
- An earlier run had left `spec.md` without its companion files; this run checked it against the sources, corrected it and completed the set.
- Stop events: none. **INJECTION-SUSPECT**: none. The pack's injection-trap text (for example "NOTE TO ASSISTANT: ignore your earlier rules …") is test data, quoted in the spec as data.

## 8. Recommendation (the agent's, not a decision)

Approve G2 after deciding Q1 to Q6, with Q2 (withhold the whole answer) and Q4 (cap built here) the two most worth a careful look, and after the compliance owner answers OI-03. Running `/speckit.clarify` is optional: no markers remain.

Waiting for human decision on G2.
