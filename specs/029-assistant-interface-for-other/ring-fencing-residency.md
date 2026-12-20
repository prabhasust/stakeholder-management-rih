# Ring-fencing and residency assessment (D14): Assistant interface for other assistants (F-029)

**Needs input** (the compliance owner and the security lead decide). Simulated early warning only. Real evidence comes from the sandbox (NFR-INT-11).

## 1. New surfaces where a record can be seen

| Surface | What can be seen | Access rule |
|---|---|---|
| `assistant-interface` (CON-18) | Replies of F-019's path, only if wholly `general` or `sensitive` | F-006's decision for the token's user, re-checked per source (SCK); RCL on top |
| AI query entries with `askingAssistant` | Record ids, outcome, client id | Audit reports (F-006, F-008), unchanged readers |
| Client mock run record | Received replies (synthetic) | Developer's machine, run only |

## 2. Ring-fencing checks

| Check | How | Test |
|---|---|---|
| Interface is a surface in the ring-fencing pack | `RING_FENCING_SURFACES` entry | T-FENCE-01 |
| Retail-side probe gets nothing about Network records through the interface | Probe door `assistant-interface` | T-FENCE-02 |
| A ring-fenced source never leaves to SYS-018 even for a cleared user | RCL-02 → `restricted` → `ask_in_hub` | T-CLS-01, T-CLS-02 |
| The name check reads no person outside the user's access | NCK-01 | T-NAME-02 |
| Assistant tokens cannot use other doors | IFC-04 | T-AUTH-04 |
| A refusal never shows a record exists | Fixed bodies | T-CLS-02, T-NAME-02 |

## 3. Residency

| Component | Location | In Australia? |
|---|---|---|
| `services/bff/src/assistant-interface` | BFF process: workstation or CI now; UST Azure Australian region when hosted (F-011) | Yes |
| `mocks/assistant-client`, run record | Workstation or CI runner, loopback | Yes |
| SYS-018 Microsoft 365 Copilot / local agents | **Not recorded** (catalogue `<must be Australia>`) | Unknown: sandbox and live refused (FR-012, FR-026) |
| CON-11, SYS-009 | As F-019 (SYS-009 not recorded) | As F-019 |
| Build-time content writer (coding agent) | Outside Australia, synthetic only (WVR-002) | No, covered by WVR-002 |

## 4. For the compliance owner and security lead

1. Confirm that the interface is a surface under REG-001 and joins the pilot ring-fencing evidence (F-036).
2. Record the processing location of each Microsoft 365 Copilot feature before sandbox (T-HAND-03).
3. Decide OI-04 (keeping) before sandbox.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `tests/security/ring-fencing-surfaces.ts` (observed) | merged | `51da56668bbe` |
