# Waiver WVR-PERF-01: long-running speed tests move to one end-to-end pass (was WVR-F051-01)

**Approved** by the product owner (Prabha Periasamy, prabhasust) on 9 Dec 2026, recording the decisions of 7 Dec 2026 quoted below. Drafted by the coordinator agent on 7 Dec 2026, 18:00. Owner, compensating controls and expiry as below (constitution Part C, rule 5).

- **Rule waived:** P12 (performance within budget), only in how it is tested inside a feature. Long-running speed tests are not run inside features:
  - runs over every screen of the list;
  - repeated-load runs of many pages;
  - load, soak and capacity runs.
- **Owner's decisions (chat, 7 Dec 2026):**
  - about 17:52: "can we skip these speed tests for now and come back to them after all features done to do an end to end speed test altogether?"
  - about 18:00: "mark that as a decision for all future changes as well. we will perform these high time budget speed test later end to end at once when entire app is ready."
- **Why:** one every-screen run took more than an hour per attempt and failed at the 1-hour limit, when its single sign-in expired. That is a test-length problem, not measured slowness. It also blocks the shared test ports for other builds.
- **Owner:** the product owner (Prabha Periasamy, prabhasust).
- **What stays inside every feature (compensating controls):**
  - quick speed checks that finish in seconds to a few minutes: the feature's own key pages or doors at the budget, with a small number of loads;
  - the no-font-file check;
  - planted-delay tests, which prove a check fails when a reply is slow;
  - store-call budgets per door.
  - The approved budgets (NFR-PERF) themselves do not change.
- **Applied so far:** F-051 T033 (its every-screen run is deferred). F-016's speed test (T036) had already passed and is unchanged.
- **Expiry:** at F-036 (pilot readiness) G4, or 31 Mar 2027, whichever comes first. Before then, one end-to-end performance pass measures every screen and door of the finished app at the approved budgets, on a quiet machine or a test environment. Each sign-in covers only one group of screens, so no session outlives its token.
- **Follow-up:**
  - The end-to-end performance pass goes into F-036's plan, or becomes its own item.
  - The coordinator steers each later feature's tasks to quick checks only, at its tasks gate.
