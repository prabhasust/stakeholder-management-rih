// The one-primary-button rule as a check (F-050 FR-013; F-013 FR-035): every view test can ask how many primary buttons a
// piece of the page holds and expect one at most. Kept next to PrimaryButton so the marker it looks for is in one place.

/** The primary buttons inside `root`. A view with more than one breaks the rule. */
export function primaryButtonsIn(root: ParentNode): Element[] {
  return [...root.querySelectorAll("[data-button='primary']")];
}
