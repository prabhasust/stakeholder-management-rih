# Pending Clarifications

## 1. Startup readiness target

**Question:** Should one command start all mocks with no tenant or internet and reach readiness within five minutes?

**Why it matters:** This is an explicit acceptance target for developer and build-pipeline startup; changing it affects test thresholds and offline execution.

**Options:**
- A. Enforce the five-minute, no-tenant, no-internet target.
- B. Require no-tenant, no-internet startup without a five-minute target.
- C. Defer startup timing to the implementation plan.

**Recommended default:** A. It follows the F-002 brief and preserves the measurable baseline already present in the spec.

**Rationale:** It is low-risk and easy to reverse; the requirement remains pending human review.

**Status:** Approved — D-01, option A. Product owner decision recorded 2026-12-01.

## 2. Mock run state isolation

**Question:** Should each mock run maintain isolated state and reset only that run?

**Why it matters:** Isolation prevents test data and state changes leaking between concurrent or repeated test runs.

**Options:**
- A. Isolate state per run and reset the selected run.
- B. Share state across all local mock runs.
- C. Let each mock choose its own isolation behavior.

**Recommended default:** A. Run isolation gives repeatable tests and is consistent with the stated mock run-state concept.

**Rationale:** It is low-risk, reversible and does not change external backend behavior.

**Status:** Approved — D-02, option A. Product owner decision recorded 2026-12-01.

## 3. F-001 dependency

**Question:** Does F-002 require F-001 repository foundation completion before implementation?

**Why it matters:** An unverified dependency could block planning or implementation sequencing.

**Options:**
- A. Treat F-001 completion as a prerequisite.
- B. Implement F-002 independently of F-001.
- C. Split shared foundation work and F-002 as needed.

**Recommended default:** A. It matches the invocation metadata and existing A-05 assumption.

**Rationale:** It is low-risk and preserves the planned feature boundary for human confirmation.

**Status:** Approved — D-03, option A. F-001 is complete and merged; product owner decision recorded 2026-12-01.

## 4. Local mock storage residency

**Question:** Which approved Australian processing location will store local developer and build-runner mock state, tokens and logs?

**Why it matters:** This is a data residency and operational question; the answer determines where local mock state may be stored.

**Options:**
- A. Use a platform-approved Australian directory or service.
- B. Allow only ephemeral memory with no persistent local storage.
- C. Use repository-local storage that remains on the developer machine.
- D. Defer the location decision until platform design.

**Recommended default:** B. Ephemeral memory has the smallest residency footprint and avoids an unapproved persistent store.

**Rationale:** B is the safest default, but it is a material data-handling decision and must not be assumed in an approved baseline.

**Status:** Approved — D-04, option B. Mock state is in memory only, is never persisted, and contains synthetic data only. Product owner decision recorded 2026-12-01.

## 5. Mock caller identity and ring-fence scope

**Question:** How does a mock caller identify its mock user, role and ring-fence scope so it receives only allowed records?

**Why it matters:** The mock access copy must represent ring-fencing and sensitivity rules consistently enough for meaningful tests without becoming proof of real-service enforcement.

**Options:**
- A. Supply synthetic caller identity and scope metadata through test configuration.
- B. Use fixed mock personas mapped to approved synthetic scope and sensitivity values.
- C. Derive scope from the mock contract only.
- D. Do not enforce mock caller scope and return synthetic records only.

**Recommended default:** B. Fixed personas make access scenarios repeatable and align seed data with scope and sensitivity.

**Rationale:** This is a security and access-rule decision, so the spec leaves it open for G2 review.

**Status:** Approved — D-05, option B. Fixed mock personas are mapped to synthetic scope and sensitivity values and carried in the mock token. Product owner decision recorded 2026-12-01.
