# CR-F035-06 — Design reference: the feed card, system entry, noted toggle and colleague picker patterns

- **Raised by** the F-035 plan session (agent), 10 Dec 2026. Owner: product owner (accepts the design reference, P21).
- **What changes:** `design/design-system.md` (version 3) has no feed, mention, noted or follow pattern (**Observed**:
  the words appear nowhere in it). §13 requires a new pattern to be added before it is used. Add, in §12.5 (components):
  - **Feed card**: actor (avatar and name / "You" / "System"), one sentence with the record link, sensitivity badge,
    relative time with exact time on hover and focus, trust strip, actions row, "Noted by". No summary text.
  - **System entry**: surface token `component.feed.system.background` → `color.surface.alt` (the F-051 first-spec value,
    `e90b42d` §4.3), the system icon and the word "System", no avatar.
  - **Noted toggle** and **Follow**: toggle buttons with icon and word, `aria-pressed`; no other acknowledgement.
  - **Colleague picker**: combobox with removable chips; at most 10.
  Each in light, dark and contrast, using existing tokens only, except the one component token above
  (`packages/design-tokens/component-tokens.ts`).
- **Why:** FR-004, FR-021, FR-027, FR-028; P21; the F-051 hand-over (`moved-out.md`) left these to F-035.
- **Impact:** design reference text and one component token; style guide's reserved "Follow" sample
  (`CommonPatternsSection.tsx:28`) becomes built; risk — low.
- **Gates to re-approve:** none; accepted before the tasks are approved (OI-F035-03).
- **Decision:** pending (product owner), DEC-F035-04.
