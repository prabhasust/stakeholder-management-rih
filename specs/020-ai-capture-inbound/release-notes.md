# Release notes (draft): F-020 AI capture (inbound)

**Ready for review (G5).** A draft for the release owner. Simulated mode only: nothing here was run against a tenant, and nothing is marked satisfied that a person has to do (see "Open items for their owners"). Read against `spec.md`; each line carries its requirement ids.

## What a user sees

- **AI suggestions in the capture review** (FR-001, FR-009). When a user opens an email or calendar-event capture item, the review is usable at once; the hub then asks the assistant once, as that user, and shows the proposal: a summary, topics, people, organisations, a role for each person, sentiment (where allowed) and any deadlines. The page says "AI suggestion · Not saved", and every value is marked "AI suggested".
- **A decision on every value** (FR-010, FR-011). The user accepts, edits or rejects each value, or chooses "Accept all suggestions" (draft commitments excepted). "Confirm and save" is refused, naming the values still waiting, until each is decided. Nothing proposed is saved or used before the user decides.
- **Draft commitments** (FR-019 to FR-021). A deadline the AI finds becomes a draft commitment. The user adds what is missing (a due date and an owner for a soft deadline), then accepts it, and it is created through the commitments feature's rules. Draft commitments are only for the item the user opened.
- **Every proposal and its outcome is logged** (FR-015, FR-016). One AI Suggestion log row per value, with its outcome (accepted, edited or rejected). Nobody can change or delete a row, and no screen reads the log yet (FR-017).
- **Roles carry their source** (FR-013). A role the user accepted as suggested is stored as `ai-confirmed`; one the user chose or edited is `user`.
- **Plain words when there is no proposal** (FR-024): "AI suggestions are switched off", "…not available now", "…not available for pasted notes", "…not available because calendar matching is off for you", "The original is not available…". Capture, confirm and dismiss work in every one of these states.
- **Nothing the user may not open** (FR-005, FR-028). Every proposed person, organisation, topic and role is checked as the user; a name the user may not open is not shown and is listed as "Not a known stakeholder".

## Defaults and limits to know

- **Sentiment is off by default** (FR-022, FR-023, Q4). It stays off until a person with a privacy sign-off switches it to Suggest, and only in a simulation. Outside simulation the switch is refused whatever sign-off is entered (DEC-F020-16). A user without the column profile never gets sentiment.
- **No suggestions for pasted notes** (FR-004, Q2 option C). The text of a pasted note is never sent to the assistant. FS-AIC-01 and FS-CAP-07 stay Partial for that source.
- **Suggest only, never Auto** (FR-012). Auto is refused.
- **Sandbox and live stay refused** (FR-031). CON-11 refuses them until each of the six conditions is recorded by a person (location, cross-region movement, permission, spend cap, log-writer control, NFR-AI-12 approval).

## What changed underneath

- **Pack 2.17.0** (DEC-F020-12, CR-F020-08): capture cases `CAP-C37` to `CAP-C40`, 80 hard cases, 15 injection traps (12 on emails or meetings and 3 in documents, see "Known"), an answer key for the proposals, `sys-009` `captureProposals`, and `ai-capture-prompts.json`. Every seed is re-derived; the directory generation id is GEN-023, reviewed by the product owner.
- **Two new doors** (`contracts/ai-capture-bff.openapi.yaml`): `requestCaptureProposal` and `finishCaptureFollowUps` (the second phase that creates accepted commitments and records outcomes, safe to repeat).
- **CON-11 gains `proposeCaptureFields`** (port 1.3.0) and the assistant mock gains rule AST-13 (mock 1.2.0).
- **The eight change requests** (`architecture/change-requests.md`): CR-F020-01 F-005 record model and records mock (RS-24); CR-F020-02 F-019 port, sentiment default and sign-off, outcomes; CR-F020-03 F-018 confirm `ai` part, dismissal, session tick, screens; CR-F020-04 F-016 role source and sentiment on confirm; CR-F020-05 F-021 exported commitment checks; CR-F020-06 F-006/F-043 ring-fence surfaces and probe door; CR-F020-07 F-013 shared labels; CR-F020-08 F-003/F-048 pack.

## Not in this release (carried)

Recorded in `implementation-notes.md` (T077) and `sandbox-handoff.md`.

| Item | Carried by |
|---|---|
| Proposals for pasted notes (FS-AIC-01, FS-CAP-07) | The product owner's baseline change request |
| Sessions and OneNote proposals (FS-KCS-02, FS-MIG-05) | F-033 |
| AI log reading surface and usage report (FS-ADM-03, FR-017) | F-034 |
| AI spend cap (NFR-AI-09) | F-034 |
| Notices (FS-NOT-06) | F-032 |
| AI-spotted commitments elsewhere (FS-R2-12) | Release 2 |
| Answer quality set (NFR-AI-07), NFR-PERF-05 | F-028 |
| Full speed pass (NFR-PERF-02) | F-036 |
| Leaver part of FS-ACC-09 | F-009 |

## Open items for their owners (none is marked satisfied)

| Item | Owner | When |
|---|---|---|
| DEC-F020-18 (NFR-PRV-06, DC-11): the collection notice must mention AI capture; joins F-018's DEC-F018-26. No text is built here | Compliance owner | Before G7 |
| DEC-F020-17: Spectral run on the contracts | Tech lead | By G5 |
| DEC-F020-16: `opinion` missing from SYS-009's data classes | Catalogue owner; compliance owner | Before sentiment is Suggest outside simulation |
| OI-08: a log row cannot be corrected or deleted; reconcile with PA-02 and NFR-PRV-05 | Product owner; compliance owner | Before sandbox |
| PA-01 to PA-05 (`privacy-assessment.md`) | Compliance owner | PA-01 before G5 |
| WVR-F020-01 precondition T-SBX-03 | Security lead | Before first sandbox use |
| Spec OI-03, OI-04, OI-07 (spend cap, processing location, NFR-AI-12 approval) | As the spec | Before sandbox |
| T-SBX-01, T-SBX-02 sandbox runs | Tech lead; product owner | After the above (`sandbox-handoff.md`) |
| E09 review, including the first instruction text `capture-proposal.md` 1.0.0 | Reviewer | G5 |
| Whether the three traps in documents move to emails or meetings (FR-037 item 4 says 15 in capture items; the key has 12 trap cases) | Product owner | G5 |

## Known on this branch

- Findings written down in `implementation-notes.md` and not fixed here: the 12-versus-15 trap decision above; the plan's arithmetic in `data-model.md` 2.1 (finding F1) and the `requested` state's size (T062); F-018's `closeAsRecorded` and the real store's rule for emptying `aiProposal` on a confirmed item (T052).
- The accepted-draft owner is a hub user id (T052).

## Shared files changed (files owned by another feature; each is named in a change request or in the notes)

See `implementation-notes.md`, "Files of other features changed", in each section. The code owners of F-005, F-006, F-013, F-016, F-018, F-019 and F-021 review those at G5.

## Cost

The run cost is zero in this build: simulated mode only, no tenant, no licence, no new cloud resource (`cost-model.md`, confirmed in T081).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/020-ai-capture-inbound/spec.md` | plan stage | not recorded here |
| `specs/020-ai-capture-inbound/architecture/change-requests.md` | plan stage | not recorded here |
| `specs/020-ai-capture-inbound/implementation-notes.md` | this run | not recorded here |
