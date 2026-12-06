# Open items for a person (from the requirements checklist and plan feedbacks 1, 2 and 3)

**Needs input**: 4 of 37 `quality.md` items stay unticked (CHK026, CHK027, CHK031, CHK035) because they are actions for a person at a later point. Eight items were settled by the product owner on 2026-12-01 (plan feedback 1), two more the same day (plan feedback 2, CHK033 and CHK034) and two more in plan feedback 3 (CHK036 and CHK037); all twelve are ticked. No Blocker remains open. Four more items for a person come from the plan decisions. Each entry gives the item, what is needed, the owner and when.

The product owner holds the tech lead, architect, security lead and compliance owner roles under WVR-001, so every decision below is theirs.

## Decided on 2026-12-01 (ticked in `quality.md`; recorded in the plan's decisions table)

| Item | Severity | Decision | Where it landed |
|---|---|---|---|
| CHK003 | Blocker | Option 2: the hub's own clock decides the approval's arrival time; the tool's timestamp is evidence only | FR-003, FR-004; plan D-CLK; `data-model.md` §1, §8; ADR-004; TS-APPR-05 |
| CHK004 | Blocker | Option 1: a yes from the check also returns the role's scopes and levels; F-009 enforces them; this feature tests the value | FR-001, FR-002; US1-19; plan D-SCP; `data-model.md` §2; TS-ELEV-20 |
| CHK005 | Blocker | Option 1: the hub also reads refused approval attempts through CON-14 and sends them to the monitoring tool. Not in SIM 5.3, so **Proposed** until the baseline is changed | FR-003, US1-20, P-16; CR-F008-04; plan D-ATT; TS-PAM-05, TS-ATT-01, 02 |
| CHK006 | High | Option 1: accepted; the maximum effective window (2M − 1 minutes from submission) is stated once, in FR-004 | FR-004; plan D-WIN; TS-APPR-06 |
| CHK018 | Low | Option 1: "near real time" is left to the client's tool; A-05 stays | plan decisions table |
| CHK028 | High | Option 2: register entries approved before any code that requests the permission (G4); the touchpoints row says so | spec touchpoints row; plan OD-2; CR-F008-02 |
| CHK030 | Medium | Option 1: the directory identifier is class `security`, confirmed under DC-02 | spec Data and classification; `privacy-assessment.md` §7 |
| CHK032 | Low | Option 1: the support role list is `general`, confirmed | spec Data and classification; `privacy-assessment.md` §7 |
| CHK033 | Blocker | The tool issues an opaque cursor for both CON-14 lists; the hub stores the last one and passes it back; no clock is compared (plan feedback 2) | FR-003, US1-20; plan D-CUR; mock contract, ADR-004, connector and mock specifications, `data-model.md` §2; TS-ATT-02, TS-ELEV-13, TS-CUR-01, TS-OBX-02 |
| CHK034 | Blocker | The reason is at most 500 characters after trimming (plan feedback 2) | FR-002, P-03, US1-3; plan D-RSN; contract; `data-model.md` §2; TS-ELEV-03 |

| CHK036 | Blocker | Reason text never leaves the hub: `reason` removed from the detail keys; a detail carrying `reason=` is refused by the builder and the mock; the refusal code moves to the key `refusal` (plan feedback 3; **the new key `refusal` is the author's proposal for the product owner to confirm**) | FR-010, US1-20; plan D-REASON; `data-model.md` §3; mock contract; TS-EVT-03, TS-ATT-01 |
| CHK037 | Blocker | A 400 to a stored cursor: the hub clears that cursor, re-reads from the first page, duplicates ignored by `eventKey` (plan feedback 3) | `data-model.md` §2; connector specification CON-14 §7; plan D-CUR-400; TS-CUR-02 |

## Open: CHK035 — Medium — import rule for `packages/security-domain`

- **What is needed**: add a rule to `.dependency-cruiser.cjs` (human-owned) that forbids `packages/security-domain` from importing `connectors/**`, `mocks/**`, `services/**` or an HTTP module (BE-03, BE-04; ADR-005). Until it exists, principle P4 in the plan is not met; it passes when the architect adds the rule.
- **Options**: 1. Add the rule before the first `packages/security-domain` task starts. 2. Add it before G5 and rely on review until then.
- **Recommendation**: option 1, so the first import mistake fails the build.
- **Owner / due**: architect (the product owner holds the role), before the first `packages/security-domain` task.

## Open: CHK026 — Low — event producers are not in `features.yml`

- **What is needed**: briefs for the features that produce the other nine event types (F-004, F-006, F-012, F-019).
- **Options**: 1. Add each as a brief at the next replanning. 2. Leave them in the Scope coverage table only.
- **Recommendation**: option 1. The product owner listed it for the next replanning.
- **Owner / due**: product owner, next replanning.

## Open: CHK027 — Medium — F-003, F-004 and F-005 are not dependencies in `features.yml`

- **What is needed**: add F-003 (it replaces the F-003 seed items and extends the answer key), F-005 (OD-1: the Dataverse adapter) and F-004 (the BFF routes cannot be mounted without its authenticator) to F-008's `depends_on`. `features.yml` is outside this feature folder.
- **Options**: 1. Add all three at the next replanning. 2. Leave F-003 in the spec's dependency note only.
- **Recommendation**: option 1. The product owner listed it for the next replanning.
- **Owner / due**: product owner, next replanning.

## Open: CHK031 — Low — nine glossary terms

- **What is needed**: the nine terms are accepted (support administrator, elevation, security event, alert, audit event, sensitivity label, retention label, client approver, approver group). `governance/harness/glossary.yaml` is human-owned, so a person adds them.
- **Options**: 1. Add all nine. 2. Add only some; use the spec's definitions for the rest.
- **Recommendation**: option 1.
- **Owner / due**: glossary owners, **before G5**.

## Open: OD-4 — contract checker

- **What is needed**: install Spectral and add an override in `.spectral.yaml` for copied vendor interfaces (the Graph copy uses Graph error bodies, which `srih-errors-use-problem-details` flags; SIM-M365-01 outranks it). Both are human-owned.
- **Owner / due**: architect (product owner), before the first task that runs the contract check.

## Open: baseline change CR-F008-04 (P-16)

- **What is needed**: add the refused-attempts operation to SIM 5.3. Until it is made, US1-20 and FR-003's last sentences are **Proposed**.
- **Owner / due**: product owner, before live; the mock and tests are designed now.

## Conditions of G4 (not of G3)

- **OD-3 — closed 2026-12-03.** A person checked each Graph path, version, permission and metering fact in ADR-003 against Microsoft's documentation; the product owner adopted decisions 1 to 6 (convergence feedback 1). ADR-003 is accepted. Q-3 is answered (USD 0.00185 per call).
- **OD-2 — closed 2026-12-03.** The corrected entries (application `AuditLogsQuery-SharePoint.Read.All` and `AuditLogsQuery-Entra.Read.All`; delegated `Files.ReadWrite.All` and `Files.Read.All`) are approved in the register (CR-F008-02). Client approval is still needed for live.
- **OD-5**: the feature branch takes the base branch before implement. Tech lead. Stays a stop condition for implement.

## Condition of G5

- **Secret scan**: the repository has no secret-scan command; G5 relies on the pipeline's secret scan. A person confirms the pipeline runs it.
