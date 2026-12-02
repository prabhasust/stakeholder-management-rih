# ADR-005 — The Bicep CLI is a pinned development tool, used offline only

- **Status:** Accepted by the product owner, as tech lead, when the plan was approved at G3 (recorded in specs/011-azure-hosting-as-code/review/tasks-feedback-1.md)
- **Requirements driving it:** FR-001, FR-022, FR-023; AZ-11; P15
- **Context:** The radar adopts "Infrastructure as code (Bicep)" with no pinned version. Templates must be compiled and linted to be tested. Agents may not sign in or deploy, and a person installs tools.
- **Options considered:**
  - **A. Bicep CLI, version pinned in `infra/tooling.json`, installed by a person under `.tools/bicep/` or on the path; `build` and `lint` only; no registry modules.** Pros: offline; no sign-in; standard. Cons: one more tool to install; a separate test suite.
  - **B. Azure CLI with its bundled Bicep.** Cons: brings sign-in and deploy commands onto the agent's path for no need.
  - **C. No compile step; text checks only.** Cons: cannot check the compiled resources (TS-25 to TS-41).
- **Decision:** A. Proposed pin `0.37.4`, a released version known to the author; the tech lead confirms or replaces it at G3 (PD-06). `npm run test:infra` fails with exit code 3 and the pinned version if the CLI is missing or differs.
- **Consequences:** `npm run test` stays runnable without the CLI (FR-022). The proposed CI job installs the pinned CLI (`pipeline/proposed/ci.yml`, a person installs). Licence: open source, no charge (C-11).
- **Reversal:** remove the job and `test:infra`; nothing else depends on the CLI.
- **Sources:** technology-radar.yaml 2.7.0 (`9f509be5d13a`); `governance/agentic/harness-tooling-matrix.yaml` (`.tools/` convention); research R-05.
