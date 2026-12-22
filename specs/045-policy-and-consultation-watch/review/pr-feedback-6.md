# pr gate feedback #6

F-045 pr gate, round 6: sent back by the coordinator under DLG-001. Review pass 6 had one blocking item (UI-01 in the register list); the coordinator showed it passes on a quiet machine (register-list 7 of 7, policy-watch-a11y 27 of 27, UI-01 3 of 3), so that item is withdrawn: change nothing for it. Rounds 4 and 5 fixes are confirmed; keep them. One fault remains that is F-045's. Fix only this; change nothing else.

Ruling 1 (blocking): a board pack export is slower on F-045 than on the base, and a base test now fails.
- Observed on the laptop, one file at a time, alternating checkouts on a quiet machine: tests/system/reports-idempotency.test.ts, case "T-NOC-01 a repeated export > really tries again after a failure that said to try again". The base (f8c685c9dd) passes 3 of 3 at 4573, 4881 and 4775 ms. F-045 (7e46bf2736, merged with base 7be428f93b) fails 3 of 3 at 5027, 5181 and 5544 ms against the 5000 ms limit. In other runs the case "keeps one user's key apart from another's and one route's from another's" also passed 5000 ms on F-045. The same file failed in the gate suite F-045-20261221T005221-f7ac.
- The case exports the V4-EXEC-RES board pack as docx twice. F-045 changes services/bff/src/server.ts (a policy watch route check on every request), the access logging steps, the settings view and the environment profile, and adds synthetic data. Find which change makes the export slower: measure the case on F-045 with each change backed out one at a time, or profile the export.
- Fix the cause in F-045's code so the case passes within 5000 ms on a quiet machine, as it does on the base. Do not raise the test's time limit and do not change the test.
- If the cause is data the board pack must now include by design, do not work around it: write the measurement before and after, and the reason, in implementation-notes.md, and stop that ruling there; the owner decides.
- Evidence to return: the cause, the change, and three runs of the file alone on a quiet machine with the case times.

Known base failures (do not fix; they fail on the base too): assistant-outside-send, assistant-offline, register-offline, local-start-simulation, scenario-cli-exit, mock-boundary T-13, commitment-timeline-kind, document-store-calls nfr_perf_02, relationship-heat-map fr_013, shell-frame.spec.ts:46, and the shots-capture CAP-02 and CAP-12 pictures.

Do not run the full npm test; run only the file above and F-045's own tests.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
