# ADR-005 — One pure access-decision package for every hub surface; the records mock keeps its own copy

- **Status:** accepted at the pr gate on 2026-12-04 by the product owner, acting as architect under WVR-001 (pr feedback 2, decision 5). Was: proposed (the architect accepts at G3; DEC-F006-03, DEC-F006-13).
- **Requirements driving it:** FR-003, FR-011, FR-025, FR-026; P7; BE-09, BE-22; SIM-MCK-16; NFR-INT-11.
- **Context:** The same rule must serve the BFF, the background service and every later surface (documents, AI, reports, notifications, feed). The store also enforces scope, clearance and column security as the user (F-005 ADR-001). The records mock must apply "a working copy of the rules" (SIM-MCK-16) and is early warning only.
- **Options considered:**
  - **A. `packages/access-model/`, pure**, importing only `packages/canonical-model/`; rights as a table; the BFF and background service call it; the mock keeps its own implementation; the answer key is the single oracle both are tested against (T-PAR-01).
  - **B. Same package also imported by the mock.** Pros: less code. Cons: a bug in the rule would be invisible in the mock, which is supposed to stand in for an independent enforcer.
  - **C. Rule inside `services/bff`.** Cons: the background service and later surfaces would copy it (FR-011).
- **Decision:** A. The hub decides role and action before any store call and checks every returned row again; a mismatch is dropped and reported, never shown.
- **Consequences:** a layering rule for `packages/access-model/` is requested (DEC-F006-18; `.dependency-cruiser.cjs` is human-owned). Later features add their surface to the ring-fencing test pack and call this package.
- **Reversal:** revert the merge.
- **Sources:** spec (`96fd3dc3aafd`); constitution 1.1.1 (`189269216006`); SIM v1.5 (`8c40d051c99b`).
