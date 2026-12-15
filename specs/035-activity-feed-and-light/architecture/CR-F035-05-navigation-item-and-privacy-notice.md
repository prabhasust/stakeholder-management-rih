# CR-F035-05 — Shell (F-010): "Activity feed" navigation item and the privacy notice paragraph

- **Raised by** the F-035 plan session (agent), 10 Dec 2026. Owner: product owner (F-010 owner).
- **What changes:**
  - **A. Navigation**: `packages/navigation-catalogue/navigation-catalogue.ts` gains the item
    `{groupKey: "my-work", itemKey: "feed", title: "Activity feed", path: "/feed", built: true}` after `my-commitments`;
    `NavigationItemKey` gains `"feed"` (the key `QuickLinkRow.tsx:15` already reserves, **Observed**).
  - **B. Who sees it**: the `shell.navigation` rows of every environment profile (local:
    `tests/fixtures/environment-profiles/simulated-local.json:131-134…`) list `feed` for every role that may view business
    records (engager, relationship owner, S&E lead, data steward, approver, executive); not for the hub administrator,
    compliance reviewer, support administrators or board-report readers (spec "Actors and access").
  - **C. Privacy notice**: `shell.privacyNotice` in every environment profile gains the paragraph of
    `activity-screens-ui.md` UI-08 (FR-024; DC-11; NFR-PRV-06). No code change (the text is a setting, **Observed**
    `services/bff/src/config/environment-profile.ts:41`).
- **Why:** FR-001 ("Activity feed" under My work), FR-024.
- **Impact:** additive; F-010's navigation tests gain the item; risk — low.
- **Gates to re-approve:** none.
- **Decision:** pending (product owner), DEC-F035-03.
