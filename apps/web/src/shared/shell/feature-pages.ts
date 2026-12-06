// Feature pages (F-014 CR-F014-03; F-010 FR-008): how a feature puts its own page behind a navigation item.
// The shell shows "not ready yet" for an item until a feature registers a page for it here. A registration may also
// own the addresses under its item (`/stakeholders/people/<id>`); then the route decision sends them to the same page,
// which shows the record or answers "not found" itself. Role hiding is still the route decision's: a page is only
// asked to render once the user's roles allow the item.
import type { ReactNode } from "react";

/** What a page shows for one address: its title and content, or `null` when it has no page at that address. */
export type FeaturePageView = { title: string; content: ReactNode } | null;

export interface FeaturePageRegistration {
  /** True when the addresses under the item (`/stakeholders/...`) are this page's too. */
  ownsSubPaths: boolean;
  render: (path: string) => FeaturePageView;
}

const registrations = new Map<string, FeaturePageRegistration>();

/** Registers the page of one navigation item. Returns the call that removes it again (used by tests). */
export function registerFeaturePage(itemKey: string, registration: FeaturePageRegistration): () => void {
  registrations.set(itemKey, registration);
  return () => {
    if (registrations.get(itemKey) === registration) registrations.delete(itemKey);
  };
}

/** The registered page of an item, or undefined when no feature has registered one. */
export function featurePageOf(itemKey: string): FeaturePageRegistration | undefined {
  return registrations.get(itemKey);
}

/** The items whose registration owns the addresses under them; the route decision reads this. */
export function subPathOwners(): ReadonlySet<string> {
  return new Set([...registrations].filter(([, registration]) => registration.ownsSubPaths).map(([itemKey]) => itemKey));
}
