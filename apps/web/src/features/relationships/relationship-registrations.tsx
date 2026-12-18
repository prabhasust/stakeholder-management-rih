// What the relationship feature puts in the shell (F-025 CR-F025-03 part B, CR-F025-05): the page of the Priority map item, which
// owns the addresses under it (`/priority-map/heat-map`, `/priority-map/needs-attention`), and the relationship status pill and
// assessment sections on a person's and an organisation's page, through the record-page slots. Returns the call that takes all of
// it away again. The screens load when first opened, so the first load of the app stays inside F-010's budget.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { relationshipPageOf, type RelationshipPage } from "./relationship-paths";
import type { StakeholderKind } from "./relationship-client";

const RelationshipScreens = lazy(() => import("./RelationshipScreens"));
const HeaderMark = lazy(() => import("./RelationshipPageParts").then((module) => ({ default: module.RelationshipHeaderMark })));
const SummarySections = lazy(() => import("./RelationshipPageParts").then((module) => ({ default: module.RelationshipSummarySections })));

const TITLES: Record<RelationshipPage, string> = { list: "Priority map", map: "Priority map", "heat-map": "Heat map", "needs-attention": "Needs attention" };

function relationshipPage(path: string): FeaturePageView {
  const page = relationshipPageOf(path, window.location.search);
  if (page === undefined) return null;
  return { title: TITLES[page], content: <Suspense fallback={<LoadingState />}><RelationshipScreens key={page === "map" ? "list" : page} page={page} /></Suspense> };
}

/** F-014's pages call a slot with the record; the register's tables are "person" and "organisation", the doors' kinds are plural. */
function slotsFor(table: "person" | "organisation", kind: StakeholderKind): () => void {
  return registerRecordPageSlots(table, {
    headerMark: (record) => <Suspense fallback={null}><HeaderMark key={record.id} kind={kind} id={record.id} /></Suspense>,
    summarySections: (record) => <Suspense fallback={<LoadingState />}><SummarySections key={record.id} kind={kind} id={record.id} /></Suspense>,
  });
}

export function registerRelationshipPages(): () => void {
  const removePage = registerFeaturePage("priority-map", { ownsSubPaths: true, render: relationshipPage });
  const removePerson = slotsFor("person", "people");
  const removeOrganisation = slotsFor("organisation", "organisations");
  return () => {
    removePage();
    removePerson();
    removeOrganisation();
  };
}
