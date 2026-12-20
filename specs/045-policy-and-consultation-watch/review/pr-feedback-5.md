# pr gate feedback #5

F-045 pr gate, round 5: sent back by the coordinator under DLG-001. Review pass 5 found 0 blocking and confirms the round 4 linkedSections change; keep it. The coordinator's gate suite F-045-20261220T071745-a863 (cloud, at 116592df75 on merge base b968ca88f3), and the same specs run alone on the laptop, found three faults that are F-045's. Fix only these; change nothing else.

Ruling 1 (blocking): in a freshly started system the policy watch list is empty.
- Observed: W1 shows "No policy items or consultations yet." (error-context of policy-watch-a11y w2-consultation-q4). So every case that opens a consultation times out at openFirstConsultation: 19 cases of policy-watch-a11y.spec.ts (the W2, W3 and W4 axe cases at 1440, 1024 and 390, and the three keyboard cases T-KBD-01) fail in the gate suite and again alone on the laptop. They failed the same way (18) in the earlier suite F-045-20261220T001034-1c08. Your note says the 52 cases passed in your session; a fresh start does not give that result, so something in your session filled the list that a fresh start does not.
- Find why a fresh start holds no watch items although data/synthetic/seeds/sys-013.json carries the PACK-ITEM-72xxxx items: how the watch store is filled when the system starts (the e2e web server start, the public sources mock, the policy watch store and mode), and whether a public sources read must happen first. Fix it in F-045's code or start path so a fresh start shows the items the answer key names.
- If the plan or spec says the list fills only after a read, the spec setup may start that read the way a user or the scheduled reader would (through the BFF), never by writing to a store; record which, and why, in implementation-notes.md.
- Evidence: before running, show that nothing listens on the ports that tests/e2e/playwright.config.ts starts (its webServer entries), so no earlier server is reused; then run policy-watch-a11y.spec.ts and policy-watch-pictures.spec.ts from that fresh start, all passing. Do not run policy-watch-speed.spec.ts (speed runs wait for the end-to-end pass, WVR-PERF-01); say it was not run.

Ruling 2 (blocking): register-list-and-pages.spec.ts:85 UI-01 (filters by organisation, owner and relationship status) passes on the base b968ca88f3 and fails on F-045, alone on the laptop and in the gate suite.
- Observed: after choosing the owner filter (option index 1) the list is empty, so the page shows a second "Clear filters" button in the no-match message, and the spec's click at line 100 finds two buttons. F-045's added data changes which owner comes first in that filter, or adds an owner with no stakeholders.
- Fix it in F-045's data or code so the earlier feature's list behaves as on the base. Do not edit register-list-and-pages.spec.ts or any other earlier feature's spec. Test first: a test that fails now and names the cause (for example, the first owner offered in the register list filter has at least one stakeholder the tester may open).

Ruling 3 (blocking): tests/unit/role-lens-key-f042-guard.test.ts fails on F-045 and passes on the base. F-045 adds its own issues PACK-ISS-80001, PACK-ISS-80002 and PACK-ISS-80004 to data/synthetic/answer-key/role-lens-answer-key.json (surfaces listed and mustNotAppear), on top of F-042's commitment. That is F-045's intended change. Update the guard so it also takes out F-045's own ids before comparing with F-042's base, with a comment that names the three ids and says F-045 (pack 2.35.0) adds them. Change nothing else in its assertion, and do not touch the answer key by hand.

Not to fix (for your notes only):
- relationship-heat-map fr_013: both cases are 5 s timeouts; the base times out on the first one too. Leave it.
- local-start-simulation-failure and shell-frame.spec.ts:46 fail on the base too. Leave them.
- The first-load bundle is 179,990 bytes against 180,000. Any change you make must keep it under; run bundle-size and state the size.

Finally: restore tracked test-results as the very last step and commit nothing under it; leave no untracked folders under test-results.

Evidence to give at the end:
- Each new test failing before and passing after (Observed).
- policy-watch-a11y.spec.ts and policy-watch-pictures.spec.ts passing from a fresh start; register-list-and-pages passing; role-lens-key-f042-guard passing.
- npm run build, bundle-size (size stated), lint and type-check passing.
- Do not run the full npm test; the coordinator runs the gate suite after your return.
- tasks.md changes only to tick boxes.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
