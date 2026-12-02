# ADR-003 — Thin templates fed by one parameters file from the describe step

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-001, FR-002, FR-023, FR-025; SC-002, SC-003; Story 2 scenario 1; NFR-ARC-10
- **Context:** One set of code must produce the hosting for any environment from its profile, with no environment value in the code, and the result must be checkable offline (agents have no sign-in). ARM templates keep expressions unresolved until deployment.
- **Options considered:**
  - **A. A describe step writes one parameters file; templates hold structure only.** Pros: every environment value is visible in one file a test can compare with the profile; templates stay free of values; works for any profile with no code change. Cons: two files make the description, not one.
  - **B. One `.bicepparam` file per environment.** Cons: environment values in the repository (against D-04 and FR-002); a client needs a new code file.
  - **C. Templates read the profile directly (`loadJsonContent`).** Cons: the path must be a constant, so a different profile needs a code change.
- **Decision:** A. `scripts/hosting/build-parameters.ts` copies and reshapes values; it computes nothing about a particular environment (subnet ranges are derived inside the templates from `addressSpace` with `cidrSubnet`).
- **Consequences:** Security: the parameters file holds resolved references, so it is written outside the repository. Testing: values tested at unit level, structure at `test:infra` level, behaviour in sandbox.
- **Reversal:** inline the parameters into a `.bicepparam` generator; templates unchanged.
- **Sources:** spec FR-001, FR-002 (`9847645c67e2`); research R-03.
