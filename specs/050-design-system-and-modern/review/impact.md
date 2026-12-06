# Impact of spec feedback 1 on other artifacts (F-050)

Spec changed: design impression 1 carried into Story 10, FR-053 to FR-063 and SC-015; FR-045, FR-046, FR-050,
FR-051 extended. No plan, tasks or analysis files exist yet, so none is stale.

For the plan (G3) to pick up:
- Components in the F-013 framework to extend: record header (FR-053), chip (FR-054), tabs (FR-059), card and
  avatar (FR-056), plus new count tile, collapsible section with trend chart, quick-link row, assistant answer
  card and conversation row.
- Style guide (FR-045): one panel per pattern with empty state and carrier note; screenshots listed per FR in the G5 pack.
- Pack generator and answer key (FR-050, FR-051): new cases for counts, series, chips, conversations, build-state setting.
- Chart palette tokens (FR-010) are used by the trend chart; the contrast report (FR-006) must include it.
- Ring-fencing assessment (D14) now also covers the conversation preview and the assistant answer card source links.
- No new data, door or behaviour; no ADR beyond D-04 and A-05.

Reviewer note: the feedback numbers the impression table rows without row 5 (tabs). Tabs are added as FR-059
because the impression lists them and the spec said only "tabs" in FR-013.
