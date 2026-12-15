# spec gate feedback #1

G2 (spec) returned for one revision for F-024 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026.

Blocking (review pass 1): the spec chose between approved sources on its own and called the choice confirmed at F-007 G2, which the F-007 G2 record does not show. The product owner has now decided it in chat on 10 Dec 2026, about 11:15: when the document store is down, nothing is saved or queued, no file is held outside the store, and the user is told to try again (option A, as F-007 builds it). Please:
1. Add it as Q6 in clarifications-pending.md and in the Clarifications section of the spec, with the texts that conflict (IT-122, NFR-INT-03, NFR-AVL-11 against D12 and F-007 Q3), the options (A no queue, user retries; B hold the upload and store it after recovery; C save the record with a file pending state, no file held), and mark it decided by the product owner on 10 Dec 2026, option A. Note that IT-122 needs a baseline change request, which the product owner raises.
2. Remove the words that say it was confirmed at F-007 G2.

Also fix the Worth fixing points of the review:
3. Say which rule applies to a person link (FR-009 same scope and sensitivity, or FR-010 with a role), so a restricted document cannot be linked to a general record through a person.
4. Say how upload and linking to issues and positions are tested on this base before F-022 builds their pages (route tests through the backend-for-frontend).
5. Name how the hub administrator changes the four lists in this build before F-034 (for example the settings route), so the no code release scenario has an action.
6. Add Word, Excel and PowerPoint file types to the synthetic allowed list (FR-027 item 13), so Edit in Microsoft 365 can be tested.
7. State in one sentence what makes two uploads the same upload, without choosing a technique.
8. Name the compliance owner in Q4.
Keep Q1 to Q5 defaults as they are.
