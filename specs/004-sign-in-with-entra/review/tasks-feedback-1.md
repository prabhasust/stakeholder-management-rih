# tasks gate feedback #1

Decisions by the product owner, who also holds the tech lead, security lead and architect roles under WVR-001. Record each as decided in the plan's decisions table with owner and date.

Plan decisions that were still open:
DG-03: accepted. DG-06: P-05 and P-08 are confirmed as proposed (the six storyline accounts, the account with no hub group, the 12 groups). DG-10: the known limit stands. DG-12: A-02 and P-02 are accepted as proposed. DG-13: accepted for local use; no certificate or key is committed. DG-14: closed; the seed holds no agent-written prose. DG-25: accepted; metadata classes may go to any approved target.
DG-05: no approved source gives the CON-01 rate limit, and none is invented. It is a setting; tests use a test-only value in the fixture profile, and the real value is set before sandbox mode.

Prerequisites:
H1: done on the base branch. The permission register lists access_as_user as approved and Directory.Read.All as approved for the UST internal environment only. The base branch is merged into this feature branch before implement, so T009 passes.
H2: the UST profile is placed by a person before the pilot. Until then start:local uses the fixture profile; say so in the tasks.
H4: the names come from the name lists F-048 adds. A task derives data/synthetic/config/invented-names.json from them by script, valid against the contract. T104 and every task after it wait until F-048 is merged and this branch has taken the base branch. No person writes a separate list.
H5: the named reviewer records the review after the seed is generated; the tasks stop there, as written.

Three more packages are approved for types and tests only: @types/react, @types/react-dom and @testing-library/dom. List them with the fifteen, pinned exactly at install.

Task fixes:
1. T010: every /api/* operation declares its 401, 403 and 429 and X-Request-Id; the /health/* operations declare security: [].
2. T009 is the first task of Phase 1, before T007; update Dependencies.
3. T055: --identity-seed is accepted only when a test harness sets it. Add a test that fails for any other caller. Add both new options to the plan's command list and the quickstart, and list them as a G3 change.
4. Correct the task numbers in the H table (T104, T125).
5. T008 reads the pack version from data/synthetic/config/pack.json. T113 takes the count of active hub users from the answer key.
6. Add a live case to the decideAuthOutcome test; an assertion that a token with no multi-factor claim is accepted; HTTPS on the Vite dev server with a TLS 1.2 test.
7. T137 carries two more items: client approval of Directory.Read.All before a client deployment, and not showing an unscreened seed to a client.

Apply every other item under Worth fixing in reviews/tasks-review.md and the findings of analysis.md.

Regenerate analysis.md and the G4 pack so hashes and counts match the current files.
