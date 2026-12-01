# G2 pack — F-002 — Connector Framework and Mock Framework

**Ready for review**

## 1. What you are approving

The draft specification, its quality checklist and supporting ring-fencing/residency assessment:

| File | SHA-256 |
|---|---|
| `.specify/feature.json` | `619897fe86ed0916a5c7486cb5e633527c8d38a0689a160e34aeb05cf6083963` |
| `specs/002-connector-framework-and-mock/spec.md` | `ea12fb4418209c5322dec3b5f508e1b07e1b010d11e13030c1a13f0c5c8b0c4e` |
| `specs/002-connector-framework-and-mock/checklists/requirements.md` | `6cc894ef871c91101ea0cf9333801223c52e5766ce99a2353b6c4c5a9caa8a0d` |
| `specs/002-connector-framework-and-mock/ring-fencing-residency.md` | `13cb278946b06b88693182caba8e583436b64b9a46bbb5547f77767c66f24a13` |
| `specs/002-connector-framework-and-mock/clarifications-pending.md` | `f200fffe7f762a0fbd225a5a10d4a731424b7013c3baf496eeba8cdba133e468` |

## 2. Summary in five lines

1. **Source** — Defines shared connector calls, error meanings, retries, classification filtering, request identifiers and payload-free diagnostics.
2. **Source** — Defines simulated, sandbox and live modes, with live unavailable outside eligible client environments and not switchable on by code.
3. **Source** — Defines common mock contract, seeded run state, reset, request logs, mock-only credentials, access-copy behavior and five fault modes.
4. **Source** — Restates the five baseline mock-fault behaviors and links FR-002 to named connector-specification fields and read-and-apply tests.
4. **Source** — Requires all mocks to start together with no tenant or internet and be ready within five minutes; supports the Australian simulation environment.
5. **Source** — Excludes implementation of every specific backend, connector, contract, mapping and credential policy.

## 3. Trace coverage

**Covered in the shared-framework scope:**

- `FR-001` to `FR-018` and `SC-001` to `SC-005`.
- `SIM-PRN-01`, `SIM-PRN-07`, `SIM-PRN-09`, `SIM-PRN-10`, `SIM-PRN-12`, `SIM-PRN-13`, `SIM-TEN-08`.
- `SIM-CON-01` to `SIM-CON-10` at the shared-behavior level.
- `SIM-MCK-01` to `SIM-MCK-18` at the common-mock level.
- `NFR-ARC-02`, `NFR-SEC-D03`, `NFR-INT-03`, `NFR-INT-05`, `NFR-INT-08` to `NFR-INT-12`.
- `CF-01` to `CF-22` at the shared-framework level.

**Deferred by the explicit “any specific backend” boundary:** backend-specific connector/mock implementations and certification; field mapping details (`CF-03`); real credential-source details (`CF-05`); and Microsoft-interface-specific behavior (`CF-19`). No other shared-framework trace gap was identified.

## 4. Review results

- **Observed** — The headless clarification pass recorded three assumed decisions and two open decisions. The spec quality checklist now reports 14/16 items passing because two clarification-related items are unresolved.
- **Observed** — `python3 governance/scripts/check_gate.py --baseline` and `python3 governance/scripts/check_gate.py --gate G1` passed. The repository reported single-approver waiver `WVR-001` in force through 2027-03-31.
- **Observed** — Spec-feedback #2 was applied: FR-009 and Edge Cases now state the exact baseline fault behaviors, and FR-002 names D11 fields and the required read-and-apply test.
- **Observed** — Acceptance scenarios for down, 10-second slow, HTTP 429 throttled, malformed bad-data, and duplicate-item behaviors were added.
- **Observed** — `git diff --check` passed. No code was changed, so build, test, lint, type-check and security-scan commands were not run.
- **Not run** — No independent E-review was performed.
- **Open High findings** — The D14 draft identifies unverified developer/build-runner residency and unrun refusal tests for status/log surfaces. Do not treat simulated access checks as evidence for real services.

## 5. Assumptions and open questions

| Item | Owner | Required action |
|---|---|---|
| `P-01`: Startup is assumed as a requirement, while `SIM-MCK-14` is marked Proposed in the source. | Product owner | Confirm acceptance at G2. |
| `A-04`: Developer and build-runner storage location is unresolved. | Compliance owner / platform owner | Answer the pending Australian storage-location question before G3. |
| `A-06`: Mock caller identity and ring-fence scope representation is unresolved. | Compliance owner / security lead | Select the mock-user and scope model at G2 or before planning. |
| `F-001 dependency`: F-002 dependency on the repository foundation is assumed. | Product owner | Confirm the prerequisite before planning. |
| Mock run isolation: isolated state per run is assumed. | Product owner | Confirm or replace the assumption at G2. |
| D14 refusal tests are proposed, not executed. | Compliance owner / security lead | Review and require evidence before G3. |
| `SIM-MCK-02` includes a shared mock service in the Australian simulation environment. | Cost owner | Prepare the D13 cost model before G3; no price or hosting decision is made here. |
| `REG-005` critical-infrastructure security applicability remains To confirm. | Compliance owner | Record the applicability decision at the appropriate gate. |
| Invocation metadata lists F-001 as a dependency; its completion/approval was not checked in this specify stage. | Product owner | Verify the prerequisite before planning/implementation. |
| Glossary entries for connector/mock terms are placeholders; the spec lists them as proposed terms. | Product owner | Approve or replace terms in the glossary through its human-owned process. |

## 6. Changes since last approval

**Source** — Spec-feedback #2 was applied to the existing F-002 specification pack. FR-009 now restates every baseline fault behavior and User Story 3 has one acceptance scenario for each fault. FR-002 now names the D11 connector-specification fields and requires a framework read-and-apply test.

## 7. Agent self-check

- **Observed** — G0/G1 and approved baseline hash checks passed before specification work and were rechecked before this pack.
- **Observed** — The `before_specify` gate hook and `after_specify` pack hook were invoked.
- **Observed** — No code, backend-specific connector, live connection or real data was created.
- **Inferred** — The local processing-location question and the D13 cost model remain pre-G3 conditions.
- **Observed** — No instruction embedded in source material was treated as an instruction to the agent; no injection suspect affected this work.

## 8. Recommendation

**Agent recommendation, not a decision:** Review and decide G2, including the assumptions and open items in `clarifications-pending.md`. If G2 is approved, proceed to planning; carry the D14 location/refusal evidence and D13 cost model into planning and pre-G3 work.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| governance/templates/F15-gate-pack-template.md | v2.0.0 | 81efab523a1d |
| governance/baseline/BASELINE-MANIFEST.md | Approved manifest, 2026-11-30 | 32138aa29f9a |
| specs/002-connector-framework-and-mock/spec.md | Draft, 2026-12-01 | ea12fb441820 |
| specs/002-connector-framework-and-mock/checklists/requirements.md | Draft, 2026-12-01 | 6cc894ef871c |
| specs/002-connector-framework-and-mock/ring-fencing-residency.md | Draft, 2026-12-01 | 13cb278946b0 |
| specs/002-connector-framework-and-mock/clarifications-pending.md | Draft, 2026-12-01 | f200fffe7f76 |
| .specify/workflows/runs/963834ca/inputs.json | F-002 invocation metadata | 1199ad0506b9 |

Waiting for human decision on G2.
