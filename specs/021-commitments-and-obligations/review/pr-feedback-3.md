# pr gate feedback #3

Third build round at the code gate (product owner, 10 Dec 2026). The second round fixed T111, T117, T118, T119 and the door-inventory 429. One blocking finding remains.

1. Due-state is a day off between about 13:00 and 24:00 UTC: the records mock shifts the pack by the UTC day while the doors use the Canberra day (Observed by the coordinator at 21:33 UTC: commitment-board fr_019 gives overdue 15 where the key has 12). Shift the pack by the Canberra day, as canberraDateOf in packages/commitment-rules does. Write a failing test first with a faked clock at 22:00 UTC (and one at 02:00 UTC), then re-run commitment-list, commitment-board and commitment-page with both clocks and record the results.
2. Not blocking (the coordinator ran register-list-and-pages.spec.ts on the laptop: 7 of 7 on the base and 7 of 7 on sdd/F-021, 26 s and 29 s). The cloud failure was the cloud machine's speed. Record it in the notes. Reducing contactOf's per-row reads is a follow-up, not this round (WVR-PERF-01).
3. Restore the tracked test-results files (git restore test-results) and commit none of them.
4. Product owner's security decisions: CR-F021-12 accepted as written (skip the interaction read for commitment links, single caller); two access-log read entries per open accepted (fuller audit trail, no data in either entry), the changed fs_acc_08 test stays. F-021 will be squashed on merge (clears the gitleaks false positive in wip commit 47f8d959ae).
T113 (pictures) and T114 (secret scan) stay with the coordinator. Commit messages T### [FR-###] where a task is done.
