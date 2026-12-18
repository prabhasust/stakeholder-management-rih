// What the Policy watch screens put in the shell (F-045 contracts/policy-watch-ui.md section 1): the page of the `policy-watch` item,
// owning the addresses under it. The screens load only when someone opens one, so the first load of the app stays inside F-010's
// budget. Returns the call that takes the page away.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import { LinkedWatchItems } from "./LinkedWatchItems";
import type { LinkedRecordKind } from "./policy-watch-client";
import { usePolicyWatchClient } from "./policy-watch-session";
import { WATCH_WORDS } from "./policy-watch-messages";
import { policyWatchPageOf } from "./policy-watch-paths";

const PolicyWatchScreens = lazy(() => import("./PolicyWatchScreens"));

function policyWatchPage(path: string): FeaturePageView {
  const address = policyWatchPageOf(path);
  if (address === undefined) return null;
  return {
    title: address.page === "list" ? WATCH_WORDS.title : "Policy watch item",
    content: <Suspense fallback={<LoadingState />}><PolicyWatchScreens address={address} /></Suspense>,
  };
}

/** The linked-items section, for the kind of record page it is drawn on; it reads with the signed-in session's client. */
function LinkedSection({ recordKind, recordId }: { recordKind: LinkedRecordKind; recordId: string }) {
  return <LinkedWatchItems client={usePolicyWatchClient()} recordKind={recordKind} recordId={recordId} />;
}

/** F-045 CR-F045-04: the issue page and the person page show the policy items linked to them. Returns the call that takes them away. */
export function registerPolicyWatchSlots(): () => void {
  const removeIssue = registerRecordPageSlots("srih_issue", {
    summarySections: (record) => <LinkedSection recordKind="issues" recordId={record.id} />,
  });
  const removePerson = registerRecordPageSlots("person", {
    summarySections: (record) => <LinkedSection recordKind="people" recordId={record.id} />,
  });
  return () => { removeIssue(); removePerson(); };
}

export function registerPolicyWatchPages(): () => void {
  return registerFeaturePage("policy-watch", { ownsSubPaths: true, render: policyWatchPage });
}
