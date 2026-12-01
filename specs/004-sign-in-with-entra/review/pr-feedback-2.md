# pr gate feedback #2

Restart decision (G10) and code-gate feedback by the product owner, also holding the tech lead and security lead roles under WVR-001. The stop note for T104 is closed: F-048 is merged, and a person has merged the base branch into this branch. That merge is uncommitted in this folder with its conflicts already resolved, except the one decided below. Do not abort it; the driver commits it with the feature.

Decision on the one remaining conflict: the test in tests/integration/nothing-leaves.test.ts that allows no HTTP module under services/ belongs to the background service and checks services/background/ only. The backend-for-frontend may use node:https in services/bff/src/auth/fetch-json.ts to reach the identity service named in the environment profile, with the pinned certificate. Limit that test to services/background/ and say why in a comment. Add a test for the backend-for-frontend that its only outbound calls go to the identity service addresses from the profile.

One run manager: in the full local start every mock, the flows mock included, shares one run manager, so a mock-control reset or fault reaches every mock. Change mocks/flows as little as needed and keep its tests passing.

Then continue the build from T104 and work through the remaining tasks in order, test first, without stopping to ask whether to continue. Notes for the seed tasks:
- The synthetic data generator is now F-048's (pack srih-local-pack, Local size). Build the identity seed through it and its seed routing; do not add a second generator path.
- Pack version: T120 raises the pack to the next minor version above what the pack configuration holds now, not to 1.1.0. Tests read the version from the pack configuration.
- Fault fixtures and access plants follow the pack's rules: two fault fixtures inside each seed's records; use the access plants the pack defines.
- The names come from the name lists F-048 added (T140, T141).
Stop at T125 for the named reviewer's record, as the tasks say; finish every task that does not depend on it first.

Write the How to read this change note and the G5 pack when the last task is done.
