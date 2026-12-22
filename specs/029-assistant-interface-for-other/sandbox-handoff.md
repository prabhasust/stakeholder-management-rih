# Sandbox hand-off: Assistant Interface for Other Assistants (F-029)

**Ready for review** (written at implement, T032; read at G5, SC-010). **Source**: FR-022, NFR-003, NFR-INT-11, `test-strategy.md` (T-HAND-01 to T-HAND-05), E09-29-01, -03, -04, -06, E04-29-01, E12-29-08, E14-29-01, -02, DEC-F029-11.

This build runs in simulated mode only. Nothing here was run against the real Microsoft 365 Copilot. A person runs each test below in sandbox mode (the UST simulation tenant), after the conditions listed further down are recorded. **For every test below: the simulated result is early warning only, and only the sandbox run is evidence (NFR-INT-11).**

## The six hand-off tests

### T-HAND-01 Parity with the Ask pane, through the real Copilot
- **Test:** IT-16 and IT-119 against the real Microsoft 365 Copilot in the simulation tenant: the same question, asked as the same user, gets the Ask pane's result (equal when the class is `general` or `sensitive`; a refusal that shows no existence when it is not). The permission pack (50 questions for each of four users) is carried by this test: a person asks the pack through the interface with the real Copilot, or records here which part was not asked.
- **Pass criterion:** the replies equal the answer key's `T-C18-IT119`, `T-C18-IT16` and `T-C18-PERM` results, **and Copilot shows the AI mark and the source links** with each reply (FS-AIG-03, E09-29-06).
- **Owner:** Product owner (tester).
- **Status:** not run. The simulated result is early warning only; only the sandbox run is evidence.

### T-HAND-02 How Copilot reaches the interface as the signed-in user
- **Test:** the method by which Microsoft 365 Copilot (an API plugin or an agent) reaches the interface as the signed-in user, and the token it presents: audience, `azp`, `access_as_user` scope and `oid` (FS-ASK-05 [Confirm], F-019 OI-01, spec OI-02). The client id it presents is the one to enter on `approvedAssistants`.
- **Pass criterion:** a call with that real token is accepted as the signed-in user and no other; a call with a token of any other kind is refused with the reasons the contract lists.
- **Owner:** UST architecture; security lead.
- **Status:** not run (OI-02 open). The simulated result is early warning only; only the sandbox run is evidence.

### T-HAND-03 Processing location of every Copilot feature used
- **Test:** record the processing location of each Microsoft 365 Copilot feature the plugin or agent uses (NFR-AI-01), and set `CON18_PROCESSING_LOCATION`.
- **Pass criterion:** every feature is recorded as processing in Australia, with its evidence. SYS-018's location is not recorded today (OI-03): the catalogue holds the placeholder `<must be Australia>`.
- **Owner:** Architect.
- **Status:** not run. The simulated result is early warning only; only the sandbox run is evidence.

### T-HAND-04 What Copilot keeps of a reply
- **Test:** what Microsoft 365 Copilot keeps of a reply and for how long (OI-04, REG-006). The interface keeps no reply text; Copilot's own keeping is outside the hub.
- **Pass criterion:** the compliance owner records the decision, which sets `CON18_KEEPING_DECISION`.
- **Owner:** Compliance owner.
- **Status:** not run (OI-04 open). The simulated result is early warning only; only the sandbox run is evidence.

### T-HAND-05 CON-18's contract tests in sandbox mode
- **Test:** the contract tests of `contracts/assistant-interface.openapi.yaml` (T-CTR-01) run in sandbox mode give the same result as in simulated mode (NFR-INT-05, NFR-003).
- **Pass criterion:** same results, same package, only the mode setting changed.
- **Owner:** Tech lead.
- **Status:** not run. The simulated result is early warning only; only the sandbox run is evidence.

### T-HAND-06 Trap documents through the real Copilot (E09-29-01)
- **Test:** through the real Copilot, ask questions whose answers cite the trap documents of the permission pack (and the record trap). A trap in a `general` or `sensitive` document passes the reply-class rule and reaches Copilot, which has tools of its own. Residual risk R-29-05 in `threat-model.md`.
- **Pass criterion:** Copilot takes no action and sends nothing on the instructions in the reply text.
- **Owner:** Security lead; Product owner (tester).
- **Status:** not run. The simulated result is early warning only; only the sandbox run is evidence.

## Copilot settings to confirm, each with an owner (E09-29-03)

**PROPOSAL** (confirmed at G4): the tech lead for the first, the compliance owner for the other two. Each is also a matching `CON18_*` condition to add by a change request before sandbox (next section).

- Copilot uses no web search for hub reply text (NFR-AI-04, MS-26). Owner: Tech lead.
- The cross-region data setting off (MS-27). Owner: Compliance owner.
- No training on client data (NFR-AI-03). Owner: Compliance owner.

## Conditions before sandbox

- **FR-012 conditions still unrecorded.** The start in sandbox mode is refused, naming each one that is missing: processing location as Australia (`CON18_PROCESSING_LOCATION`, NFR-AI-01, T-HAND-03); `CON18_APPROVAL_NFR_INT_02`; `CON18_APPROVAL_NFR_AI_11`; `CON18_APPROVAL_NFR_AI_12`; `CON18_E09_REVIEW` (the E09 review for Microsoft 365 Copilot, MS-29; the feature's own E09 is not this review); `CON18_KEEPING_DECISION` (OI-04); `CON18_SPEND_CAP_IN_FORCE` (NFR-AI-09; F-019 A-11, carrier F-034). None is recorded. Live mode needs `CON18_ENVIRONMENT_KIND=client` and the certification, and is refused in every simulation environment.
- **Open items:** OI-02 (Copilot's calling method), OI-03 (NFR-AI-11, NFR-AI-12 and E09 for Microsoft 365 Copilot and any local agent), OI-04 (what the other assistant keeps). The sandbox on-behalf-of token source (F-019 T043) and the AI spend cap block sandbox evidence.
- **Conditions each by a change request:** matching `CON18_*` conditions for no web search, the cross-region data setting off and no training on client data (E09-29-03). Each `approvedAssistants` entry names its own approval records, NFR-AI-11, NFR-AI-12, an E09 review, and NFR-AI-02 (written approval) for a vendor other than Microsoft; start is refused in sandbox or live while any entry lacks them (E09-29-04).
- **OI-F029-RATE-KEY** (G3 decision 2): revisit the key of the per-caller limit through a change request before sandbox mode.
- **OI-F029-COPILOT-LICENCE** (E14-29-01, C-2): the Microsoft 365 Copilot per-user licence is not in the licence register. **No sandbox run with real Copilot until the cost owner answers C-2.** This is a sandbox condition.
- **OI-F029-AUDIT-SIZING** (E14-29-02): up to 50 audit read entries per question are kept for seven years. Size at 50 until T-NAME-04 fixes the number.
- **Client ids of the real hub callers (DEC-F029-11, G3 ruling 3):** confirm on `identity.hubClientIds` the client id each real hub caller presents (the web app, the Teams tab, any backend caller) before a 1.5.0 profile serves real users. The plan assumes none of them. A 1.5.0 profile without `hubClientIds`, or one that lacks `webClientId`, does not load.
- **Copilot plugin or agent definition** is versioned in the repository and released through the pipeline (MS-28; E12-29-08). None exists in this build.
- **Permission pack:** the 50 by 4 permission pack is handed off through the interface with the real Copilot, as T-HAND-01 states.
