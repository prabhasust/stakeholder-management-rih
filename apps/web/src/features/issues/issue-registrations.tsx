// What the issue screens put in the shell (F-022 CR-F022-06): the page of the Issues item, which owns the addresses under it
// (`/issues/new`, `/issues/<id>`, `/issues/<id>/edit`), and "Issue" in the header's quick create, which F-013 lists only for a user
// who may create business records. Returns the call that takes both away.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerQuickCreate } from "../../shared/records/quick-create-registry";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { navigate } from "../../shared/shell/routing";
import { issuePageOf, NEW_ISSUE_PATH } from "./issue-paths";

// Loaded when someone opens one, so the first load of the app stays inside F-010's budget.
const IssueScreens = lazy(() => import("./IssueScreens"));

const TITLES = { list: "Issues", new: "New issue", issue: "Issue", edit: "Edit issue" } as const;

function issuePage(path: string): FeaturePageView {
  const address = issuePageOf(path);
  if (address === undefined) return null;
  return { title: TITLES[address.page], content: <Suspense fallback={<LoadingState />}><IssueScreens address={address} /></Suspense> };
}

// The shell registers once before its first route decision and again from an effect, so the earlier quick-create entry is
// taken away first and the menu never shows "Issue" twice.
let removeQuickCreate: (() => void) | undefined;

export function registerIssuePages(): () => void {
  const removePage = registerFeaturePage("issues", { ownsSubPaths: true, render: issuePage });
  removeQuickCreate?.();
  const removeCreate = registerQuickCreate({ label: "Issue", kindClass: "business", run: () => navigate(NEW_ISSUE_PATH) });
  removeQuickCreate = removeCreate;
  return () => {
    removePage();
    removeCreate();
    if (removeQuickCreate === removeCreate) removeQuickCreate = undefined;
  };
}
