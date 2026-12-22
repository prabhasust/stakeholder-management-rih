# pr gate feedback #4

F-045 pr gate, round 4: sent back by the coordinator under DLG-001 for one blocking regression. Review pass 4 confirms every round 3 ruling as sound; change nothing else.

Ruling 1 (blocking, G3 change request CR-F045-05, decided here as the smallest additive change): the person page must keep F-025's relationship sections and also show F-045's linked policy items.
- Cause (review pass 4, read in code): apps/web/src/shared/records/record-page-slots.ts registerRecordPageSlots merges with { ...existing, ...slots }, so F-045's summarySections for the person table replaces F-025's (relationship-registrations.tsx). register-list-and-pages.spec.ts:118 (UI-02) fails on it.
- Decision: add one new optional slot, linkedSections, to RecordPageSlots. apps/web/src/features/register/PersonRecordPage.tsx draws it after summarySections, and apps/web/src/features/issues/IssuePage.tsx draws it right after its own summarySections. F-045 registers its linked policy items in linkedSections for both person and issue, and no longer uses summarySections. Do not change how summarySections merges, and do not change any other feature's registration: F-025, proving, documents, activity and the rest stay as they are.
- Test first: a web test that registers both F-025's relationship sections and F-045's linked section for the person table and shows both on the page, failing before the change; UI-02 passing after it. Record CR-F045-05 in implementation-notes.md and in the plan documents the tasks name, for the person to re-approve at this gate.
- Keep the new section lazily loaded; the first-load budget stays 180,000 bytes and is not raised. Report the new size.

Ruling 2: shell-frame.spec.ts "opening an allowed item's address directly shows the same page as choosing it" fails the same way in the F-030, F-032, F-039 and F-042 gate suites (Observed by the coordinator): it is a base failure, not F-045's. Leave it.

Ruling 3: restore test-results/ with git checkout HEAD -- test-results as the very last step and commit nothing under it. Keep one implementation-notes.md (the feature folder); remove the duplicate section from the root file only if F-045 added it.

Evidence to give at the end:
- The new test failing before and passing after (Observed); register-list-and-pages.spec.ts and the policy watch browser specs passing; npm run build and bundle-size passing with the size stated.
- lint and type-check passing.
- Do not run the full npm test; the coordinator runs the gate suite after your return.
- tasks.md changes only to tick boxes.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
