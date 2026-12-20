// What the Policy watch screens put in the shell (F-045 contracts/policy-watch-ui.md section 1): the page of the `policy-watch` item,
// owning the addresses under it. The screens load only when someone opens one, so the first load of the app stays inside F-010's
// budget. Returns the call that takes the page away.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import type { LinkedRecordKind } from "./policy-watch-client";
import { POLICY_WATCH_TITLE } from "./policy-watch-title";

const PolicyWatchScreens = lazy(() => import("./PolicyWatchScreens"));

/** The screens read the address themselves, so the address rules load with them; an address with no screen answers "not found" there. */
function policyWatchPage(path: string): FeaturePageView {
  return { title: POLICY_WATCH_TITLE, content: <Suspense fallback={<LoadingState />}><PolicyWatchScreens path={path} /></Suspense> };
}

const LinkedSection = lazy(() => import("./LinkedSection"));

/** The record pages that show linked policy items, and the kind of record each is. */
const LINKED_PAGES: ReadonlyArray<readonly [string, LinkedRecordKind]> = [["srih_issue", "issues"], ["person", "people"]];

/**
 * F-045 CR-F045-04, CR-F045-14: the issue page and the person page show the policy items linked to them, in the `linkedSections` slot
 * so F-025's `summarySections` on the person page stay. The section's code loads when such a page is opened. Returns the call that takes them away.
 */
export function registerPolicyWatchSlots(): () => void {
  const removers = LINKED_PAGES.map(([table, recordKind]) => registerRecordPageSlots(table, {
    linkedSections: (record) => <Suspense fallback={<LoadingState />}><LinkedSection recordKind={recordKind} recordId={record.id} /></Suspense>,
  }));
  return () => removers.forEach((remove) => remove());
}

/** The page, and the sections on the issue and person pages: one call for the shell, one call to take them all away. */
export function registerPolicyWatch(): () => void {
  const removePage = registerFeaturePage("policy-watch", { ownsSubPaths: true, render: policyWatchPage });
  const removeSections = registerPolicyWatchSlots();
  return () => { removePage(); removeSections(); };
}
